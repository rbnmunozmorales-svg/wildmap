"""Se ejecuta una sola vez en el Mac de Rubén para autorizar la subida al canal.

Uso: python3 autorizar_youtube.py ~/Downloads/client_secret_XXXX.json

Abre el navegador; Rubén elige el canal Emprendimiento Salvaje y acepta.
El token se guarda en el Escritorio (no se muestra en pantalla) para pegarlo
en los secretos de GitHub como YT_REFRESH_TOKEN. Después se borra ese archivo.
"""

import pathlib
import sys

from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/youtube.upload",
          "https://www.googleapis.com/auth/youtube"]

flow = InstalledAppFlow.from_client_secrets_file(sys.argv[1], SCOPES)
cred = flow.run_local_server(port=0, prompt="consent", access_type="offline")

canal = build("youtube", "v3", credentials=cred).channels().list(part="snippet", mine=True).execute()
nombre = canal["items"][0]["snippet"]["title"] if canal.get("items") else "(ninguno)"

destino = pathlib.Path.home() / "Desktop" / "YT_REFRESH_TOKEN.txt"
destino.write_text(cred.refresh_token)
print(f"Canal autorizado: {nombre}")
print(f"Token guardado en {destino}")
