@echo off
setlocal
cd /d "%~dp0.."
if exist Library\Desktop\ninelives exit /b 1
call mvn -f java\pom.xml package
if errorlevel 1 exit /b 1
mkdir java\target\desktop-input
copy /Y java\target\ninelives.jar java\target\desktop-input\ninelives.jar >nul
if errorlevel 1 exit /b 1
jpackage --type app-image --name ninelives --app-version 0.2.4 --dest Library\Desktop ^
 --input java\target\desktop-input --main-jar ninelives.jar --icon NineLives.ico ^
 --main-class music.ninelives.NineLives --java-options "--enable-native-access=ALL-UNNAMED" --java-options "-Duser.dir=$APPDIR/.." ^
 --add-modules java.base,java.desktop,java.xml,java.prefs,java.logging,java.sql,jdk.httpserver,jdk.unsupported,jdk.crypto.ec,jdk.zipfs
if errorlevel 1 exit /b 1
for %%d in (Assets Upright models vendor) do (
  xcopy /E /I /Y /Q "%%d" "Library\Desktop\ninelives\app\%%d" || exit /b 1
)
for %%f in (*.html *.js *.css NineLives.ico Felix.json CREDITS.md) do copy /Y "%%f" "Library\Desktop\ninelives\app\" >nul || exit /b 1
exit /b 0
