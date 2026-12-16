param([string]$Root, [int]$Port = 8765)
$l = New-Object Net.HttpListener
$l.Prefixes.Add("http://localhost:$Port/")
$l.Start()
Write-Host "Serving $Root on http://localhost:$Port/"
while ($l.IsListening) {
  $ctx = $l.GetContext()
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  # Local tool output: PUT writes generated data files below js/neu or tools.
  if ($ctx.Request.HttpMethod -eq 'PUT' -and ($path -like 'js/neu/*' -or $path -like 'tools/*')) {
    $sr = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8)
    [IO.File]::WriteAllText((Join-Path $Root $path), $sr.ReadToEnd(), (New-Object Text.UTF8Encoding($false)))
    $ctx.Response.StatusCode = 204; $ctx.Response.Close(); continue
  }
  if ($path -eq '') { $path = 'index.html' }
  $file = Join-Path $Root $path
  if (-not (Test-Path $file -PathType Leaf)) { $file = Join-Path $PSScriptRoot $path }
  if (Test-Path $file -PathType Leaf) {
    $bytes = [IO.File]::ReadAllBytes($file)
    if ($file -like '*.html') { $ctx.Response.ContentType = 'text/html; charset=utf-8' }
    if ($file -like '*.mp3') { $ctx.Response.ContentType = 'audio/mpeg' }
    if ($file -like '*.js') { $ctx.Response.ContentType = 'text/javascript; charset=utf-8' }
    if ($file -like '*.css') { $ctx.Response.ContentType = 'text/css; charset=utf-8' }
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else {
    $ctx.Response.StatusCode = 404
  }
  $ctx.Response.Close()
}
