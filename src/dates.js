import { format, parseISO } from 'date-fns'

// Data files store dates as YYYY-MM-DD.
export const formatDate = (date) => format(parseISO(date), 'd MMM yyyy')
export const formatMonth = (date) => format(parseISO(date), 'MMM yyyy')
