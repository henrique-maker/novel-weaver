@echo off
setlocal
cd /d C:\Users\Pichau\CascadeProjects\novel-weaver

rem Build once on startup (safe for daily use). If you want faster startup, remove the build line.
call npm.cmd run build

rem Serve the built app
call npm.cmd run preview -- --host --port 5173
