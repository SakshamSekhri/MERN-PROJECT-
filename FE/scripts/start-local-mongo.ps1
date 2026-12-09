$ErrorActionPreference = 'Stop'

$projectDirectory = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dataDirectory = Join-Path $projectDirectory '.mongo-data'
$installRoot = 'C:\Program Files\MongoDB\Server'
$server = Get-ChildItem -LiteralPath $installRoot -Directory |
    Sort-Object Name -Descending |
    Select-Object -First 1

if (-not $server) {
    throw 'MongoDB Community Server is not installed under C:\Program Files\MongoDB\Server.'
}

$mongod = Join-Path $server.FullName 'bin\mongod.exe'
if (-not (Test-Path -LiteralPath $mongod)) {
    throw "MongoDB server executable was not found at $mongod"
}

New-Item -ItemType Directory -Path $dataDirectory -Force | Out-Null
Write-Host 'Starting local MongoDB on 127.0.0.1:27017. Leave this terminal open.'
& $mongod --dbpath $dataDirectory --bind_ip 127.0.0.1 --port 27017 --logpath (Join-Path $dataDirectory 'mongod.log') --logappend --quiet
