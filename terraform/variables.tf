variable "tenancy_ocid" {
  type        = string
  description = "OCID del tenancy de Oracle Cloud Infrastructure"
}

variable "user_ocid" {
  type        = string
  description = "OCID del usuario de OCI que ejecuta Terraform"
}

variable "fingerprint" {
  type        = string
  description = "Fingerprint de la API key del usuario OCI"
}

variable "private_key_path" {
  type        = string
  description = "Ruta local al archivo PEM de la API key de OCI"
  default     = "oci_api_key.pem"
}

variable "region" {
  type        = string
  description = "Región de OCI (por ejemplo sa-saopaulo-1 o us-ashburn-1)"
  default     = "us-ashburn-1"
}

variable "compartment_ocid" {
  type        = string
  description = "OCID del compartment donde se crea la infraestructura"
}

variable "ssh_public_key" {
  type        = string
  description = "Contenido de la clave pública SSH para el usuario ubuntu"
}

variable "availability_domain_index" {
  type        = number
  description = "Índice de la zona de disponibilidad a usar (0, 1, 2)"
  default     = 0
}

variable "instance_shape" {
  type        = string
  description = "Shape de la instancia. VM.Standard.E2.1.Micro es Always Free"
  default     = "VM.Standard.E2.1.Micro"
}

variable "instance_ocpus" {
  type        = number
  description = "OCPUs para shapes flexibles (A1.Flex). Ignorado en E2.1.Micro"
  default     = 2
}

variable "instance_memory_gb" {
  type        = number
  description = "Memoria en GB para shapes flexibles (A1.Flex)"
  default     = 8
}

variable "vcn_cidr" {
  type    = string
  default = "10.0.0.0/16"
}

variable "subnet_cidr" {
  type    = string
  default = "10.0.1.0/24"
}

variable "project_name" {
  type    = string
  default = "avior-pagos"
}

variable "vm_display_name" {
  type    = string
  default = "avior-pagos-vm"
}
