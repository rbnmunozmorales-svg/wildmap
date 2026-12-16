"""Sube a WildMap las grabaciones de Zoom de 11.10K (martes) y Aura Dorada (miércoles).

Qué hace, en orden:
1. Pide a Zoom las grabaciones en la nube de los últimos DIAS_ATRAS días.
2. Decide el programa por el tema de la reunión (Aura Dorada o 11.10K).
3. Si ese programa ya tiene un directo con esa fecha en WildMap, no hace nada (no duplica).
4. Descarga el vídeo, lo sube a YouTube como oculto, sin descripción y con la miniatura del programa.
5. Lo da de alta en la tabla public.directos, publicado.

Las credenciales llegan por variables de entorno (secretos de GitHub), nunca escritas aquí.
"""

import datetime as dt
import os
import pathlib
import sys
import tempfile

import requests
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

DIAS_ATRAS = int(os.environ.get("DIAS_ATRAS", "3"))
AQUI = pathlib.Path(__file__).parent

PROGRAMAS = {
    "aura": {"nombre": "Aura Dorada", "miniatura": AQUI / "miniaturas" / "aura.jpg"},
    "11.10k": {"nombre": "11.10K", "miniatura": AQUI / "miniaturas" / "1110k.jpg"},
}

MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]


def env(nombre):
    valor = os.environ.get(nombre)
    if not valor:
        sys.exit(f"Falta el secreto {nombre}")
    return valor


def programa_de(tema):
    t = tema.lower().replace(" ", "").replace(".", "")
    if "aura" in t:
        return "aura"
    if "1110k" in t or "1110" in t:
        return "11.10k"
    return None


# ---------- Zoom ----------

def token_zoom():
    r = requests.post(
        "https://zoom.us/oauth/token",
        params={"grant_type": "account_credentials", "account_id": env("ZOOM_ACCOUNT_ID")},
        auth=(env("ZOOM_CLIENT_ID"), env("ZOOM_CLIENT_SECRET")),
        timeout=30,
    )
    r.raise_for_status()
    return r.json()["access_token"]


def grabaciones_zoom(token):
    hoy = dt.date.today()
    r = requests.get(
        "https://api.zoom.us/v2/users/me/recordings",
        headers={"Authorization": f"Bearer {token}"},
        params={"from": str(hoy - dt.timedelta(days=DIAS_ATRAS)), "to": str(hoy), "page_size": 100},
        timeout=30,
    )
    r.raise_for_status()
    return r.json().get("meetings", [])


def mejor_mp4(reunion):
    mp4 = [f for f in reunion.get("recording_files", [])
           if f.get("file_type") == "MP4" and f.get("status") == "completed"]
    if not mp4:
        return None
    # Preferimos pantalla compartida + cámara; si no, el más grande.
    for vista in ("shared_screen_with_speaker_view", "active_speaker", "speaker_view"):
        for f in mp4:
            if f.get("recording_type") == vista:
                return f
    return max(mp4, key=lambda f: f.get("file_size", 0))


def descargar(url, token, destino):
    with requests.get(url, headers={"Authorization": f"Bearer {token}"}, stream=True, timeout=60) as r:
        r.raise_for_status()
        with open(destino, "wb") as f:
            for trozo in r.iter_content(chunk_size=8 * 1024 * 1024):
                f.write(trozo)


# ---------- Supabase ----------

def supabase(metodo, ruta, **kwargs):
    clave = env("SUPABASE_SERVICE_ROLE_KEY")
    r = requests.request(
        metodo,
        f"{env('SUPABASE_URL')}/rest/v1/{ruta}",
        headers={"apikey": clave, "Authorization": f"Bearer {clave}",
                 "Content-Type": "application/json", "Prefer": "return=representation"},
        timeout=30,
        **kwargs,
    )
    r.raise_for_status()
    return r.json()


def ya_existe(programa, fecha):
    filas = supabase("GET", "directos", params={
        "select": "id", "programa": f"eq.{programa}", "fecha": f"eq.{fecha}", "seccion": "is.null"})
    return len(filas) > 0


# ---------- YouTube ----------

def youtube():
    cred = Credentials(
        token=None,
        refresh_token=env("YT_REFRESH_TOKEN"),
        client_id=env("YT_CLIENT_ID"),
        client_secret=env("YT_CLIENT_SECRET"),
        token_uri="https://oauth2.googleapis.com/token",
        scopes=["https://www.googleapis.com/auth/youtube.upload",
                "https://www.googleapis.com/auth/youtube"],
    )
    return build("youtube", "v3", credentials=cred, cache_discovery=False)


def subir_youtube(yt, ruta, titulo, miniatura):
    peticion = yt.videos().insert(
        part="snippet,status",
        body={
            "snippet": {"title": titulo, "description": "", "categoryId": "27", "defaultLanguage": "es"},
            "status": {"privacyStatus": "unlisted", "selfDeclaredMadeForKids": False},
        },
        media_body=MediaFileUpload(str(ruta), chunksize=64 * 1024 * 1024, resumable=True),
    )
    respuesta = None
    while respuesta is None:
        estado, respuesta = peticion.next_chunk()
        if estado:
            print(f"  subida {int(estado.progress() * 100)} %", flush=True)
    video_id = respuesta["id"]
    yt.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(str(miniatura))).execute()
    return video_id


# ---------- Principal ----------

def main():
    zoom = token_zoom()
    reuniones = grabaciones_zoom(zoom)
    print(f"Grabaciones en Zoom en los últimos {DIAS_ATRAS} días: {len(reuniones)}")
    yt = None
    subidas = 0

    for reunion in reuniones:
        tema = reunion.get("topic", "")
        programa = programa_de(tema)
        if not programa:
            print(f"- «{tema}»: no es 11.10K ni Aura Dorada, se ignora")
            continue

        inicio = dt.datetime.fromisoformat(reunion["start_time"].replace("Z", "+00:00"))
        fecha = inicio.astimezone(dt.timezone(dt.timedelta(hours=4))).date()  # hora de Georgia
        if ya_existe(programa, str(fecha)):
            print(f"- «{tema}» {fecha}: ya está en WildMap, no se toca")
            continue

        archivo = mejor_mp4(reunion)
        if not archivo:
            print(f"- «{tema}» {fecha}: Zoom aún no tiene el vídeo listo, se reintenta en la próxima pasada")
            continue

        info = PROGRAMAS[programa]
        titulo = f"{info['nombre']} · {fecha.day} {MESES[fecha.month - 1]} {fecha.year}"
        print(f"- «{tema}» {fecha}: subiendo como «{titulo}»", flush=True)

        with tempfile.TemporaryDirectory() as tmp:
            ruta = pathlib.Path(tmp) / "sesion.mp4"
            descargar(archivo["download_url"], zoom, ruta)
            print(f"  descargado, {ruta.stat().st_size / 1e6:.0f} MB", flush=True)
            yt = yt or youtube()
            video_id = subir_youtube(yt, ruta, titulo, info["miniatura"])

        supabase("POST", "directos", json={
            "programa": programa, "titulo": titulo, "fecha": str(fecha),
            "youtube": video_id, "publicado": True})
        print(f"  listo: https://youtu.be/{video_id} y alta en WildMap")
        subidas += 1

    print(f"Fin. Sesiones nuevas subidas: {subidas}")


if __name__ == "__main__":
    main()
