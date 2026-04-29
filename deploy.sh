#!/bin/bash

# BakeIt ERP - Azure Functions Deployment Script

set -e

echo "🚀 BakeIt Enterprise ERP - Azure Deployment"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi

if ! command -v az &> /dev/null; then
    echo -e "${RED}❌ Azure CLI is not installed${NC}"
    echo "Install from: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
    exit 1
fi

if ! command -v func &> /dev/null; then
    echo -e "${RED}❌ Azure Functions Core Tools is not installed${NC}"
    echo "Install from: https://docs.microsoft.com/en-us/azure/azure-functions/functions-run-local"
    exit 1
fi

echo -e "${GREEN}✓ All prerequisites found${NC}"

# Get deployment parameters
echo -e "\n${YELLOW}Enter deployment parameters:${NC}"
read -p "Azure Resource Group: " RESOURCE_GROUP
read -p "Function App Name: " FUNCTION_APP_NAME
read -p "Storage Account Name: " STORAGE_ACCOUNT
read -p "Region (e.g., eastus): " REGION

# Firebase credentials
echo -e "\n${YELLOW}Enter Firebase credentials:${NC}"
read -p "Firebase Project ID: " FIREBASE_PROJECT_ID
read -p "Firebase Storage Bucket: " FIREBASE_STORAGE_BUCKET
read -p "Firebase Database URL: " FIREBASE_DATABASE_URL
read -p "Firebase API Key: " FIREBASE_API_KEY
read -p "Firebase Auth Domain: " FIREBASE_AUTH_DOMAIN

# Build
echo -e "\n${YELLOW}Building project...${NC}"
npm run build
echo -e "${GREEN}✓ Build complete${NC}"

# Create resource group
echo -e "\n${YELLOW}Creating resource group...${NC}"
az group create --name "$RESOURCE_GROUP" --location "$REGION" || true
echo -e "${GREEN}✓ Resource group ready${NC}"

# Create storage account
echo -e "\n${YELLOW}Creating storage account...${NC}"
az storage account create \
  --name "$STORAGE_ACCOUNT" \
  --resource-group "$RESOURCE_GROUP" \
  --location "$REGION" \
  --sku Standard_LRS || true
echo -e "${GREEN}✓ Storage account ready${NC}"

# Create function app
echo -e "\n${YELLOW}Creating function app...${NC}"
az functionapp create \
  --resource-group "$RESOURCE_GROUP" \
  --consumption-plan-name "bakeit-plan" \
  --runtime node \
  --runtime-version 18 \
  --functions-version 4 \
  --name "$FUNCTION_APP_NAME" \
  --storage-account "$STORAGE_ACCOUNT" || true
echo -e "${GREEN}✓ Function app created${NC}"

# Configure app settings
echo -e "\n${YELLOW}Configuring app settings...${NC}"
az functionapp config appsettings set \
  --name "$FUNCTION_APP_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --settings \
    FIREBASE_PROJECT_ID="$FIREBASE_PROJECT_ID" \
    FIREBASE_STORAGE_BUCKET="$FIREBASE_STORAGE_BUCKET" \
    FIREBASE_DATABASE_URL="$FIREBASE_DATABASE_URL" \
    FIREBASE_API_KEY="$FIREBASE_API_KEY" \
    FIREBASE_AUTH_DOMAIN="$FIREBASE_AUTH_DOMAIN"
echo -e "${GREEN}✓ App settings configured${NC}"

# Deploy
echo -e "\n${YELLOW}Deploying functions...${NC}"
func azure functionapp publish "$FUNCTION_APP_NAME" --build remote
echo -e "${GREEN}✓ Deployment complete${NC}"

echo -e "\n${GREEN}=========================================="
echo "✓ BakeIt ERP deployed successfully!"
echo "=========================================="
echo -e "Function App URL: https://${FUNCTION_APP_NAME}.azurewebsites.net${NC}"
