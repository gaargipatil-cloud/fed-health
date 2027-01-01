import { useEffect, useState } from 'react'
import { getDiseases } from '../api/client'

// Loads the list of diseases once, for any page that needs the disease tabs
export default function useDiseases() {
  const [diseases, setDiseases] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    getDiseases().then(setDiseases).catch((e) => setError(e.message))
  }, [])
  return { diseases, error }
}