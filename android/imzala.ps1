# Siyer-Uno: Play Store'a yüklenecek imzalı paketi (.aab) üretir.
# İlk çalıştırmada yükleme anahtarını (upload-key.jks) oluşturur; şifreyi sen belirlersin.
# Anahtarı ve şifreyi kaybetme: sonraki her güncellemeyi aynı anahtarla imzalaman gerekir.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path 'upload-key.jks')) {
    Write-Host 'Yükleme anahtarı oluşturuluyor. keytool şimdi bir şifre ve birkaç bilgi (ad, kurum, şehir, ülke kodu TR) soracak.'
    keytool -genkeypair -v -storetype PKCS12 -keystore upload-key.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
    if ($LASTEXITCODE -ne 0) { throw 'Anahtar oluşturulamadı.' }
}

$sec = Read-Host 'Anahtar şifresi' -AsSecureString
$env:SIYER_STORE_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
try {
    Push-Location ..
    npm run build
    Pop-Location
    .\gradlew.bat bundleRelease
    if ($LASTEXITCODE -ne 0) { throw 'Derleme başarısız.' }
} finally {
    Remove-Item Env:SIYER_STORE_PASSWORD -ErrorAction SilentlyContinue
}

New-Item -ItemType Directory -Force ..\store | Out-Null
$out = '..\store\SiyerUno-imzali.aab'
Copy-Item app\build\outputs\bundle\release\app-release.aab $out -Force
Write-Host "Hazır: $(Resolve-Path $out). Bu dosyayı Play Console'a yükle."
