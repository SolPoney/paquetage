#!/usr/bin/env bash
# Crée la clé de signature Android, UNE FOIS, sur VOTRE machine.
# Sans clé stable, chaque APK a une signature différente : impossible de mettre à jour
# l'app sans la désinstaller (et perdre ses listes).
#
# Prérequis : keytool (sudo apt install openjdk-21-jre-headless) et gh connecté (gh auth login).
set -euo pipefail

KS="${1:-$HOME/.android-keys/paquetage-release.jks}"
ALIAS="paquetage"
mkdir -p "$(dirname "$KS")"
chmod 700 "$(dirname "$KS")"

if [[ -f "$KS" ]]; then
  echo "Le keystore existe déjà : $KS (on ne l'écrase pas)." >&2
  exit 1
fi

read -rsp "Mot de passe du keystore (12 caractères min., à mettre dans Bitwarden) : " PASS; echo
[[ ${#PASS} -ge 12 ]] || { echo "Trop court." >&2; exit 1; }

keytool -genkeypair -v -keystore "$KS" -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$PASS" -keypass "$PASS" -dname "CN=Paquetage, O=Thomas Soret, C=FR"
chmod 600 "$KS"

echo "Envoi des secrets au dépôt GitHub (chiffrés côté GitHub, jamais dans le code)…"
base64 -w0 "$KS" | gh secret set ANDROID_KEYSTORE_BASE64
printf '%s' "$PASS"  | gh secret set ANDROID_KEYSTORE_PASSWORD
printf '%s' "$ALIAS" | gh secret set ANDROID_KEY_ALIAS
printf '%s' "$PASS"  | gh secret set ANDROID_KEY_PASSWORD

echo "OK. Sauvegardez $KS hors de l'ordinateur (clé USB chiffrée / Bitwarden en pièce jointe)."
echo "Perdre ce fichier = ne plus jamais pouvoir mettre à jour l'app installée."
