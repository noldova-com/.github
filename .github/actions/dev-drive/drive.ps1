# @license
# Copyright (c) Noldova.
#
# This source code is licensed under the license found in the
# LICENSE file in the root directory of this source tree.

# Gives the dev-drive step its drive under the given letter, D on the runners, and says which case it met:
# - the letter free: it makes the drive, NTFS on the runner's raw local NVMe disk, or a Dev Drive in a virtual disk on C: when there is none;
# - a fixed, writable NTFS or ReFS volume there, empty or holding the runner's workspace: it uses that volume as it is, as GitHub's Windows 11
#   Arm64 images now hold their workspace on D: (actions/runner-images#15314);
# - a CD-ROM there: it moves the CD-ROM to a free letter, then makes the drive;
# - anything else there: it fails, saying what holds the letter, and changes no disk.
# The test workflow, dev-drive-test.yml, runs each case under letters of its own.
param(
  [Parameter(Mandatory)] [ValidatePattern('^[A-Z]$')] [string] $Letter,
  [string] $Workspace = '',
  [Parameter(Mandatory)] [string] $Temp
)

$ErrorActionPreference = 'Stop'
$drive = "${Letter}:"
$root = "$drive\"
$ignored = @('System Volume Information', '$RECYCLE.BIN')

function Describe-Volume {
  $volume = Get-CimInstance Win32_Volume -Filter "DriveLetter='$drive'"
  if (-not $volume) {
    return "$drive is in use but no volume holds it"
  }
  $types = @{ 0 = 'unknown'; 1 = 'no root'; 2 = 'removable'; 3 = 'fixed'; 4 = 'network'; 5 = 'CD-ROM'; 6 = 'RAM disk' }
  $size = if ($volume.Capacity) { "{0:N1} GB" -f ($volume.Capacity / 1GB) } else { 'no size' }
  $file = if ($volume.FileSystem) { $volume.FileSystem } else { 'no file system' }
  return "$drive is a $($types[[int] $volume.DriveType]) volume, $file, $size, labelled '$($volume.Label)'"
}

function Test-Writable {
  $probe = Join-Path $root ".dev-drive-probe-$PID"
  try {
    Set-Content -LiteralPath $probe -Value '' -ErrorAction Stop
    Remove-Item -LiteralPath $probe -Force -ErrorAction Stop
    return $true
  }
  catch {
    return $false
  }
}

function Find-FreeLetter {
  $used = @((Get-CimInstance Win32_Volume | Where-Object DriveLetter).DriveLetter) + @((Get-PSDrive -PSProvider FileSystem).Name | ForEach-Object { "${_}:" })
  foreach ($candidate in [char[]] 'EFGHIJKLMNOPQRSTUVWXYZ') {
    if ("${candidate}:" -notin $used) {
      return "${candidate}:"
    }
  }
  throw 'No drive letter from E: to Z: is free.'
}

function New-Drive {
  $disk = Get-Disk | Where-Object { $_.BusType -eq 'NVMe' -and $_.PartitionStyle -eq 'RAW' } | Select-Object -First 1
  if ($disk) {
    Initialize-Disk -Number $disk.Number -PartitionStyle GPT
    New-Partition -DiskNumber $disk.Number -UseMaximumSize -DriveLetter $Letter | Format-Volume -FileSystem NTFS -Force | Out-Null
    Write-Output "$drive is NTFS on the runner's local NVMe disk."
    return
  }
  Write-Output "The runner has no raw NVMe disk, so $drive is a Dev Drive in a virtual disk on C:."
  $vhd = Join-Path $Temp "dev-drive-$Letter.vhdx"
  $script = Join-Path $Temp "dev-drive-$Letter.txt"
  Set-Content -LiteralPath $script -Encoding ascii -Value @(
    "create vdisk file=`"$vhd`" maximum=40960 type=expandable", "select vdisk file=`"$vhd`"", 'attach vdisk', 'convert gpt', 'create partition primary',
    "assign letter=$Letter")
  fsutil devdrv enable /disallowAv
  if ($LASTEXITCODE -ne 0) { throw "fsutil devdrv enable failed with exit code $LASTEXITCODE." }
  diskpart /s $script
  if ($LASTEXITCODE -ne 0) { throw "diskpart failed with exit code $LASTEXITCODE." }
  'Y' | format.com $drive /DevDrv /Q /V:DevDrive /Y
  if ($LASTEXITCODE -ne 0) { throw "format failed with exit code $LASTEXITCODE." }
  fsutil devdrv query $drive
}

if (-not (Test-Path -LiteralPath $root)) {
  Write-Output "$drive is free, so the step makes it."
  New-Drive
  exit 0
}

$description = Describe-Volume
$volume = Get-CimInstance Win32_Volume -Filter "DriveLetter='$drive'"
if ($volume -and [int] $volume.DriveType -eq 5) {
  $free = Find-FreeLetter
  Write-Output "$description; the step moves it to $free and makes $drive."
  Set-CimInstance -InputObject $volume -Property @{ DriveLetter = $free }
  New-Drive
  exit 0
}
# The probe write comes only after the entries and the workspace say the volume is the step's to use, so a volume holding anything else gets no write.
if ($volume -and [int] $volume.DriveType -eq 3 -and $volume.FileSystem -in @('NTFS', 'ReFS')) {
  $entries = @(Get-ChildItem -LiteralPath $root -Force | Where-Object { $_.Name -notin $ignored })
  if ($entries.Count -eq 0 -and (Test-Writable)) {
    Write-Output "$description, empty and writable, so the step uses it as it is."
    exit 0
  }
  if ($Workspace -ne '' -and $Workspace.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and (Test-Writable)) {
    Write-Output "$description, writable and holding the runner's workspace, $Workspace, so the step uses it as it is."
    exit 0
  }
}
Write-Output "::error::$description, neither free, nor an empty or the runner's own fixed, writable NTFS or ReFS volume, nor a CD-ROM, so the step can't use it and changes no disk."
exit 1
