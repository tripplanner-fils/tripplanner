import { request } from './client'

export interface Health {
  status: string
}

export const getHealth = () => request<Health>('/health')
