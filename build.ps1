param(
 [string]$Jdk=$env:JAVA_HOME,
 [string]$Platform="$env:ANDROID_HOME\platforms\android-37",
 [string]$BuildTools="$env:ANDROID_HOME\build-tools\37.0.0"
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:JAVA_HOME=$Jdk
$env:PATH="$Jdk\bin;$env:PATH"
$jar=Join-Path $Platform 'android.jar'
$tools=Resolve-Path -LiteralPath $BuildTools
function Invoke-DaleStep([string]$program,[string[]]$arguments){
 & $program @arguments
 if($LASTEXITCODE -ne 0){ throw "$program exited with $LASTEXITCODE" }
}
if(!(Test-Path $jar)){throw "Missing Android platform $jar"}
$out='build/'+[Guid]::NewGuid().ToString('N').Substring(0,10)
New-Item -ItemType Directory -Force -Path "$out/gen","$out/classes","$out/dex",'.private','dist' | Out-Null
$src='app/src/main'
Invoke-DaleStep "$tools\aapt2.exe" @('compile','--dir',"$src/res",'-o',"$out/res.zip")
Invoke-DaleStep "$tools\aapt2.exe" @('link','-o',"$out/base.apk",'-I',$jar,'--manifest',"$src/AndroidManifest.xml",
 '--version-code','3','--version-name','1.2','--java',"$out/gen",'-A',"$src/assets","$out/res.zip")
$javaFiles=Get-ChildItem "$src/java","$out/gen" -File -Filter *.java -Recurse | ForEach-Object {Resolve-Path -Relative $_.FullName}
Invoke-DaleStep "$Jdk\bin\javac.exe" (@('-encoding','UTF-8','--release','17','-classpath',$jar,'-d',"$out/classes")+$javaFiles)
Invoke-DaleStep "$Jdk\bin\jar.exe" @('cf',"$out/classes.jar",'-C',"$out/classes",'.')
Invoke-DaleStep "$Jdk\bin\java.exe" @('-cp',"$tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','33','--lib',$jar,'--output',"$out/dex","$out/classes.jar")
Invoke-DaleStep "$Jdk\bin\jar.exe" @('uf',"$out/base.apk",'-C',"$out/dex",'classes.dex')
Invoke-DaleStep "$tools\zipalign.exe" @('-f','4',"$out/base.apk","$out/aligned.apk")
$key='.private/dale.p12'
$pass='.private/signing.txt'
if(!(Test-Path $key)){
 $bytes=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
 [IO.File]::WriteAllText((Join-Path $PSScriptRoot $pass),[Convert]::ToBase64String($bytes))
 Invoke-DaleStep "$Jdk\bin\keytool.exe" @('-genkeypair','-alias','dale','-keyalg','RSA','-keysize','3072','-storetype','PKCS12','-validity','10000','-dname','CN=Dale','-keystore',$key,'-storepass:file',$pass)
}
$apk='dist/Dale-v1.2.apk'
Invoke-DaleStep "$Jdk\bin\java.exe" @('-jar',"$tools\lib\apksigner.jar",'sign','--ks',$key,'--ks-pass',"file:$pass",'--v4-signing-enabled','false','--out',$apk,"$out/aligned.apk")
Invoke-DaleStep "$Jdk\bin\java.exe" @('-jar',"$tools\lib\apksigner.jar",'verify','--verbose',$apk)
Copy-Item -LiteralPath $apk -Destination 'dist/Dale.apk' -Force
Get-FileHash $apk -Algorithm SHA256
