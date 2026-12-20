param([Parameter(Mandatory)][string]$Archive)
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'PixelToCloudRecovery'
$gpg='C:\Program Files\Git\usr\bin\gpg.exe'
function ConvertTo-GitPath([string]$FilePath) {
    $path=(Resolve-Path -LiteralPath $FilePath).Path
    if($path -notmatch '^[a-zA-Z]:\\'){throw 'Use a local drive'}
    return '/'+$path[0].ToString().ToLowerInvariant()+$path.Substring(2).Replace('\','/')
}
$previous=$env:GNUPGHOME
try {
    $env:GNUPGHOME=ConvertTo-GitPath "$root\gnupg"
    $file=ConvertTo-GitPath $Archive
    $secure=Get-Content -LiteralPath "$root\passphrase.dpapi" | ConvertTo-SecureString
    $content=[Net.NetworkCredential]::new('',$secure).Password | & $gpg --batch --pinentry-mode loopback --passphrase-fd 0 --decrypt -- $file
    if($LASTEXITCODE -ne 0){throw 'Archive decryption failed'}
    $data=($content -join "`n") | ConvertFrom-Json
    if($data.version -ne 1 -or $null -eq $data.records){throw 'Invalid archive'}
    $seen=@{}
    foreach($row in $data.records){
        $id=([Guid]$row.id).ToString()
        if($seen.ContainsKey($id) -or !$row.fields -or $null -eq $row.revision -or $row.PSObject.Properties.Name -contains 'source_hash'){throw 'Invalid lead record'}
        $seen[$id]=$true
    }
    "Verified $($seen.Count) records. No data written."
} finally {
    $env:GNUPGHOME=$previous
    $secure=$content=$data=$null
}
