# Chạy trên máy Windows của bạn (có SSH tới 192.168.1.10).
# Ví dụ:
#   .\scripts\deploy-from-pc.ps1
#   .\scripts\deploy-from-pc.ps1 -Tunnel
#   .\scripts\deploy-from-pc.ps1 -Host 192.168.1.10 -User bang -Path ~/tbtech-preview

param(
  [string]$DeployHost = "192.168.1.10",
  [string]$User = "",
  [string]$Path = "~/tbtech-preview",
  [switch]$Tunnel
)

$sshTarget = if ($User) { "$User@$DeployHost" } else { $DeployHost }
$flags = if ($Tunnel) { "--tunnel" } else { "" }

$remote = @"
set -euo pipefail
cd $Path
./scripts/deploy-onprem.sh $flags
"@

Write-Host "SSH $sshTarget → deploy..."
ssh $sshTarget $remote
