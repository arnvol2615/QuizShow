# Windows-OCR (Windows.Media.Ocr) på alle .png under en mappe. Skriver «undermappe/fil.png<TAB>tekst» per bilde.
# Brukes av build-symbols.js for å finne logoer som har merkenavnet i seg.
param([string]$dir)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$tmp = Join-Path $env:TEMP 'partyquiz-ocr.png'
# Gjennomsiktige PNG-er blir svart-på-svart for OCR: legg bildet på hvit bakgrunn og forstørr ×2
function Flatten($p) { $src = [System.Drawing.Image]::FromFile($p); $w = [Math]::Max(1, $src.Width * 2); $h = [Math]::Max(1, $src.Height * 2); $bm = New-Object System.Drawing.Bitmap $w, $h; $g = [System.Drawing.Graphics]::FromImage($bm); $g.Clear([System.Drawing.Color]::White); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($src, 0, 0, $w, $h); $g.Dispose(); $src.Dispose(); $bm.Save($tmp, [System.Drawing.Imaging.ImageFormat]::Png); $bm.Dispose() }
$null = [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, $t) { $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(); $task.Result }
$eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$root = (Resolve-Path $dir).Path
Get-ChildItem $root -Recurse -Filter *.png | ForEach-Object {
  $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
  try {
    $txt = @()
    foreach ($p in @($_.FullName, 'flat')) {
      if ($p -eq 'flat') { Flatten $_.FullName; $p = $tmp }
      $f = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p)) ([Windows.Storage.StorageFile])
      $s = Wait-Op ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
      $d = Wait-Op ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $b = Wait-Op ($d.GetSoftwareBitmapAsync([Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8, [Windows.Graphics.Imaging.BitmapAlphaMode]::Premultiplied)) ([Windows.Graphics.Imaging.SoftwareBitmap])
      $r = Wait-Op ($eng.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
      $s.Dispose()
      $txt += $r.Text
    }
    "$rel`t$($txt -join ' | ')"
  } catch { "$rel`tERR" }
}
