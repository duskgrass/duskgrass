#!/bin/sh
# Builds the download from a public copy, with what goes beside it on the release page.
# sh release/build.sh <folder> <version like v0.5.0> <owner/name>     writes into the folder's parent
# A beta is marked as a pre-release on GitHub, not in its number: the new-version notice compares numbers only.
# The symbols are kept (no -s): a stripped build was flagged by Defender. The debugger's own tables are left out (-w),
# which makes the download about a fifth smaller and changes nothing the program does. Crash traces still name the lines.
set -eu
folder=$1; version=$2; repo=$3
echo "$version" | grep -qE '^v[0-9]{1,4}\.[0-9]{1,4}\.[0-9]{1,4}$' || { echo "version must look like v0.5.0"; exit 1; }
cd "$folder"
# the icon, the manifest and the version Windows shows for the file
go run github.com/tc-hib/go-winres@v0.3.3 make --in winres/winres.json --out rsrc --arch amd64 \
  --product-version "${version#v}.0" --file-version "${version#v}.0"
# the speech engine for dictation goes inside the program (needs gcc-mingw-w64-x86-64 and curl)
sh hear/build.sh
# The same source gives the same file, byte for byte, so anyone can check a release against it, but only with the same
# compiler for the speech engine: releases are built on Ubuntu 24.04 (gcc-mingw-w64-x86-64, curl, bzip2).
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -buildvcs=false \
  -ldflags "-H windowsgui -w -X main.version=$version -X main.releaseRepo=$repo" -o ../Duskgrass-Setup.exe .
rm -f rsrc_windows_amd64.syso
# nothing is released that holds a part under a licence the project has not accepted, the speech engine included
python3 -I test/licences.py .
cp LICENSE ../LICENSE.txt
python3 -I release/notices.py . > ../THIRD-PARTY-NOTICES.md
cd .. && sha256sum Duskgrass-Setup.exe LICENSE.txt THIRD-PARTY-NOTICES.md | tee SHA256SUMS.txt
