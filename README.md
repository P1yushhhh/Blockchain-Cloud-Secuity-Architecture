# Check if your EKS cluster is still active
aws eks describe-cluster --name fintech-working --region ap-south-1

# Check RDS database status  
aws rds describe-db-instances --db-instance-identifier fintech-blockchain-db --region ap-south-1

# Update kubectl context to connect to your EKS cluster
aws eks update-kubeconfig --region ap-south-1 --name fintech-working

# Verify connection
kubectl cluster-info

# See all your blockchain resources
kubectl get all -n blockchain-app

# Check nodes
kubectl get nodes

# If pods are not running, restart them
kubectl rollout restart deployment blockchain-api -n blockchain-app
kubectl rollout restart deployment geth-node -n blockchain-app

# Or scale them up if they're at 0 replicas
kubectl scale deployment blockchain-api --replicas=1 -n blockchain-app
kubectl scale deployment geth-node --replicas=1 -n blockchain-app

# Wait for pods to be ready
kubectl get pods -n blockchain-app -w




Write-Host "=== BLOCKCHAIN CLOUD SECURITY ARCHITECTURE DEMO ===" -ForegroundColor Green

# 1. Show EKS cluster infrastructure
Write-Host "`n1. Production EKS Cluster (7 nodes):" -ForegroundColor Yellow
kubectl get nodes -o wide

# 2. Show blockchain namespace resources
Write-Host "`n2. Blockchain Application Components:" -ForegroundColor Yellow
kubectl get all -n blockchain-app

# 3. Show network security policies
Write-Host "`n3. Zero-Trust Network Security (Calico):" -ForegroundColor Yellow
kubectl get networkpolicies -n blockchain-app

# 4. Show secrets and security
Write-Host "`n4. Enterprise Security (KMS, ECR, IRSA):" -ForegroundColor Yellow
kubectl get secrets -n blockchain-app
kubectl get serviceaccount blockchain-app-sa -n blockchain-app



# 5. Connect to API and test endpoints
Write-Host "`n5. Testing Live Blockchain API:" -ForegroundColor Yellow
kubectl port-forward service/blockchain-api-service 3000:3000 -n blockchain-app


Start-Sleep -Seconds 3

# Test health endpoint
Write-Host "`nHealth Check:" -ForegroundColor Cyan
curl http://localhost:3000/health

# Test KMS public key endpoint
Write-Host "`nKMS Public Key:" -ForegroundColor Cyan  
curl http://localhost:3000/publickey

# Test KMS signing endpoint
Write-Host "`nKMS Cryptographic Signing:" -ForegroundColor Cyan
curl -X POST http://localhost:3000/sign -H "Content-Type: application/json" -d '{"message":"Live Demo Message"}'

# Test blockchain integration
Write-Host "`nBlockchain Latest Block:" -ForegroundColor Cyan
curl http://localhost:3000/block/latest



# 6. Show real-time logs
Write-Host "`n6. Live Application Logs:" -ForegroundColor Yellow
kubectl logs deployment/blockchain-api -n blockchain-app --tail=10

Write-Host "`n7. Ethereum Node Logs:" -ForegroundColor Yellow  
kubectl logs deployment/geth-node -n blockchain-app --tail=10

# 8. Show resource utilization
Write-Host "`n8. Resource Utilization:" -ForegroundColor Yellow
kubectl top nodes
kubectl top pods -n blockchain-app
