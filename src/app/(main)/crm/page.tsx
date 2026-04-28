import { redirect } from 'next/navigation'

/**
 * Entry point del módulo CRM. Redirige a la pestaña por defecto: tabla de
 * Leads del lanzamiento activo. La otra pestaña (Pipeline kanban) vive en
 * `/crm/pipeline`.
 */
export default function CrmIndexPage() {
  redirect('/crm/leads')
}
