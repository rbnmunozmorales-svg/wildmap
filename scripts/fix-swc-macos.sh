#!/bin/bash
# ---------------------------------------------------------------
#  Arregla el binario nativo de SWC en macOS.
#
#  El .node de @next/swc pesa ~120 MB y viene con firma provisional
#  y el atributo com.apple.provenance. macOS lo evalua como
#  "rejected" y su validacion se queda colgada para siempre, asi que
#  `next dev` nunca llega a arrancar.
#
#  Se arregla quitando los atributos y refirmandolo en local.
#  Hay que repetirlo despues de cada npm install, por eso va como
#  postinstall.
# ---------------------------------------------------------------
[ "$(uname)" = "Darwin" ] || exit 0

encontrados=0
for f in node_modules/@next/swc-*/*.node node_modules/@swc/core-*/*.node; do
  [ -f "$f" ] || continue
  encontrados=$((encontrados + 1))
  xattr -c "$f" 2>/dev/null
  codesign --force --sign - --timestamp=none "$f" 2>/dev/null
done

if [ "$encontrados" -gt 0 ]; then
  echo "  [swc] $encontrados binario(s) nativo(s) refirmado(s) para macOS"
fi
exit 0
