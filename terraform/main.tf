# ============================================================
# AVIOR · Infraestructura en Oracle Cloud Infrastructure (OCI)
# Crea: VCN, subnet pública, internet gateway, security list,
#       VM Ubuntu con IP pública y Docker preinstalado.
# ============================================================

data "oci_identity_availability_domains" "ads" {
  compartment_id = var.compartment_ocid
}

data "oci_core_images" "ubuntu" {
  compartment_id           = var.compartment_ocid
  operating_system         = "Canonical Ubuntu"
  operating_system_version = "24.04"
  shape                    = var.instance_shape
  sort_by                  = "TIMECREATED"
  sort_order               = "DESC"
}

resource "oci_core_vcn" "avior" {
  compartment_id = var.compartment_ocid
  cidr_block     = var.vcn_cidr
  display_name   = "${var.project_name}-vcn"
  dns_label      = "aviorpagos"
}

resource "oci_core_internet_gateway" "avior" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.avior.id
  display_name   = "${var.project_name}-igw"
  enabled        = true
}

resource "oci_core_route_table" "avior" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.avior.id
  display_name   = "${var.project_name}-rt"

  route_rules {
    destination       = "0.0.0.0/0"
    destination_type  = "CIDR_BLOCK"
    network_entity_id = oci_core_internet_gateway.avior.id
  }
}

resource "oci_core_security_list" "avior" {
  compartment_id = var.compartment_ocid
  vcn_id         = oci_core_vcn.avior.id
  display_name   = "${var.project_name}-sl"

  egress_security_rules {
    destination = "0.0.0.0/0"
    protocol    = "all"
  }

  # SSH
  ingress_security_rules {
    source   = "0.0.0.0/0"
    protocol = "6"
    tcp_options {
      min = 22
      max = 22
    }
  }

  # HTTP (panel AVIOR)
  ingress_security_rules {
    source   = "0.0.0.0/0"
    protocol = "6"
    tcp_options {
      min = 80
      max = 80
    }
  }

  # HTTPS (opcional / dominio)
  ingress_security_rules {
    source   = "0.0.0.0/0"
    protocol = "6"
    tcp_options {
      min = 443
      max = 443
    }
  }

  # ICMP para diagnóstico (ping / path MTU)
  ingress_security_rules {
    source = "0.0.0.0/0"
    protocol = "1"
    icmp_options {
      type = 3
      code = 4
    }
  }
}

resource "oci_core_subnet" "public" {
  compartment_id             = var.compartment_ocid
  vcn_id                     = oci_core_vcn.avior.id
  cidr_block                 = var.subnet_cidr
  display_name               = "${var.project_name}-public-subnet"
  dns_label                  = "public"
  security_list_ids          = [oci_core_security_list.avior.id]
  route_table_id             = oci_core_route_table.avior.id
  prohibit_public_ip_on_vnic = false
}

resource "oci_core_instance" "avior_vm" {
  compartment_id      = var.compartment_ocid
  availability_domain = data.oci_identity_availability_domains.ads.availability_domains[var.availability_domain_index].name
  display_name        = var.vm_display_name
  shape               = var.instance_shape

  dynamic "shape_config" {
    for_each = can(regex("Flex", var.instance_shape)) ? [1] : []
    content {
      ocpus         = var.instance_ocpus
      memory_in_gbs = var.instance_memory_gb
    }
  }

  create_vnic_details {
    subnet_id        = oci_core_subnet.public.id
    display_name     = "${var.vm_display_name}-vnic"
    assign_public_ip = true
    hostname_label   = "avior-pagos"
  }

  source_details {
    source_type = "image"
    source_id   = data.oci_core_images.ubuntu.images[0].id
  }

  metadata = {
    ssh_authorized_keys = var.ssh_public_key
    user_data           = base64encode(file("${path.module}/cloud-init.yaml"))
  }

  freeform_tags = {
    Project   = var.project_name
    ManagedBy = "Terraform"
    Course    = "SISTEMAS III"
  }
}
