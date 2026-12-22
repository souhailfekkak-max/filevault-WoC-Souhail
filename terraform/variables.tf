variable "location" {
  type        = string
  description = "Azure region for resources. Use eastus for better free tier support"
  default     = "eastus"
}

variable "prefix" {
  type    = string
  default = "filevault"
}

variable "node_vm_size" {
  type        = string
  description = "VM size for AKS nodes. Requires 2+ cores and 4GB+ RAM. Free tier option: standard_d2ads_v7"
  default     = "standard_d2ads_v7"
}