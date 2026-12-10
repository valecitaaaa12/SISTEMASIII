output "public_ip" {
  description = "IP pública de la VM AVIOR en OCI"
  value       = oci_core_instance.avior_vm.public_ip
}

output "panel_url" {
  description = "URL del panel publicado"
  value       = "http://${oci_core_instance.avior_vm.public_ip}"
}

output "ssh_command" {
  description = "Comando para conectarse por SSH a la VM"
  value       = "ssh -i <ruta-clave-privada> ubuntu@${oci_core_instance.avior_vm.public_ip}"
}

output "instance_id" {
  description = "OCID de la instancia"
  value       = oci_core_instance.avior_vm.id
}

output "vcn_id" {
  value = oci_core_vcn.avior.id
}

output "subnet_id" {
  value = oci_core_subnet.public.id
}
