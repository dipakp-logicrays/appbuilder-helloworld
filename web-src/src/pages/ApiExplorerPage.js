import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Button,
  ComboBox,
  Content,
  Flex,
  Heading,
  InlineAlert,
  Item,
  Picker,
  Text,
  View
} from '@adobe/react-spectrum'
import {
  COUNTRY_API_OPTIONS,
  DEFAULT_COUNTRY_CODE,
  buildCountryOperation,
  executeCountryApiOperation,
  fetchExplorerOptions,
  getOperationMeta,
  isValidOperationKey,
  normalizeCode
} from '../api/countries'
import HeroBanner from '../components/common/HeroBanner'
import { CountryViewSkeleton } from '../components/common/SkeletonLoaders'
import ApiResponseTabs from '../components/countries/ApiResponseTabs'
import CountryVisualView from '../components/countries/CountryVisualView'

export default function ApiExplorerPage ({ meshUrl, store }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawOp = searchParams.get('op')
  const selectedOp = isValidOperationKey(rawOp) ? rawOp : 'combined'
  const operationMeta = getOperationMeta(selectedOp)
  const rawCountry = normalizeCode(searchParams.get('country'))
  const selectedCountry = rawCountry || DEFAULT_COUNTRY_CODE
  const selectedContinent = normalizeCode(searchParams.get('continent'))

  const [countries, setCountries] = useState([])
  const [continents, setContinents] = useState([])
  const countryToContinentRef = useRef({})
  const requestIdRef = useRef(0)
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [optionsError, setOptionsError] = useState('')
  const [optionsRetryKey, setOptionsRetryKey] = useState(0)

  const [result, setResult] = useState(null)
  const [resultOpKey, setResultOpKey] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [failedMeta, setFailedMeta] = useState(null)
  const [isDirty, setIsDirty] = useState(false)

  // Load live Country & Continent dropdown options once from CountriesAPI
  useEffect(() => {
    let active = true
    setOptionsLoading(true)
    setOptionsError('')

    fetchExplorerOptions({ meshUrl, store })
      .then((opts) => {
        if (!active) {
          return
        }
        countryToContinentRef.current = opts.countryToContinent || {}
        setCountries(opts.countries)
        setContinents(opts.continents)
      })
      .catch((err) => {
        if (!active) {
          return
        }
        setOptionsError(err?.message || 'Failed to load country dropdown options.')
      })
      .finally(() => {
        if (active) {
          setOptionsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [meshUrl, store, optionsRetryKey])

  async function runOperation ({
    op = selectedOp,
    country = selectedCountry,
    continent = selectedContinent
  } = {}) {
    const safeOp = isValidOperationKey(op) ? op : 'combined'
    const meta = getOperationMeta(safeOp)
    const cleanCountry = normalizeCode(country)
    const cleanContinent = meta.supportsContinent ? normalizeCode(continent) : ''
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId

    setLoading(true)
    setError('')
    setFailedMeta(null)
    setIsDirty(false)

    try {
      const res = await executeCountryApiOperation(safeOp, {
        countryCode: cleanCountry,
        continentCode: cleanContinent,
        countryToContinent: countryToContinentRef.current,
        meshUrl,
        store
      })
      if (requestIdRef.current !== requestId) {
        return
      }
      setResult(res)
      setResultOpKey(safeOp)
    } catch (err) {
      if (requestIdRef.current !== requestId) {
        return
      }
      setResult(null)
      setResultOpKey(null)
      setError(err?.message || 'Country API request failed.')
      setFailedMeta({
        operation: err?.operation || meta,
        query: err?.query || '',
        variables: err?.variables || {},
        elapsedMs: typeof err?.elapsedMs === 'number' ? err.elapsedMs : undefined
      })
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false)
      }
    }
  }

  const previewMeta = useMemo(() => {
    if (failedMeta && !isDirty) {
      return failedMeta
    }
    if (result && !isDirty) {
      return {
        operation: result.operation,
        query: result.query,
        variables: result.variables,
        elapsedMs: result.elapsedMs
      }
    }
    try {
      const built = buildCountryOperation(selectedOp, {
        countryCode: selectedCountry,
        continentCode: operationMeta.supportsContinent ? selectedContinent : '',
        countryToContinent: countryToContinentRef.current
      })
      return { ...built, elapsedMs: undefined }
    } catch {
      return { operation: operationMeta, query: '', variables: {}, elapsedMs: undefined }
    }
  }, [failedMeta, result, isDirty, selectedOp, selectedCountry, selectedContinent, optionsLoading, operationMeta])

  function updateParams ({ op = selectedOp, country = selectedCountry, continent = selectedContinent }) {
    const nextOp = isValidOperationKey(op) ? op : 'combined'
    const meta = getOperationMeta(nextOp)
    const next = new URLSearchParams()

    if (nextOp !== 'combined') {
      next.set('op', nextOp)
    }
    const cleanCountry = normalizeCode(country)
    if (meta.requiresCountry && cleanCountry && cleanCountry !== DEFAULT_COUNTRY_CODE) {
      next.set('country', cleanCountry)
    }
    const cleanContinent = normalizeCode(continent)
    if (meta.supportsContinent && cleanContinent) {
      next.set('continent', cleanContinent)
    }
    setSearchParams(next)
  }

  function handleOpChange (nextKey) {
    const nextOp = String(nextKey)
    updateParams({ op: nextOp })
    setError('')
    setFailedMeta(null)
    setIsDirty(true)
  }

  function handleCountryChange (nextKey) {
    if (nextKey === null || nextKey === undefined || nextKey === '') {
      return
    }
    updateParams({ op: selectedOp, country: String(nextKey) })
    setError('')
    setFailedMeta(null)
    setIsDirty(true)
  }

  function handleContinentChange (nextKey) {
    const raw = String(nextKey || '')
    updateParams({ op: 'allCountries', continent: raw === 'ALL' ? '' : raw })
    setError('')
    setFailedMeta(null)
    setIsDirty(true)
  }

  function handleRunClick () {
    runOperation({
      op: selectedOp,
      country: selectedCountry,
      continent: selectedContinent
    })
  }

  function handleBorderCountrySelect (nextCode) {
    const clean = normalizeCode(nextCode)
    if (!clean) {
      return
    }
    const targetOp = operationMeta.requiresCountry ? selectedOp : 'combined'
    updateParams({ op: targetOp, country: clean })
    runOperation({ op: targetOp, country: clean, continent: '' })
  }

  function handleExploreContinent (contCode) {
    updateParams({ op: 'allCountries', continent: contCode })
    runOperation({ op: 'allCountries', country: selectedCountry, continent: contCode })
  }

  function handleRetryAll () {
    if (optionsError) {
      setOptionsRetryKey((k) => k + 1)
    }
    runOperation()
  }

  const skeletonVariant = selectedOp === 'allCountries' || selectedOp === 'continents'
    ? 'table'
    : 'card'

  const showIdlePrompt = !loading && !result && !error

  return (
    <Flex direction="column" gap="size-300">
      <HeroBanner
        compact
        eyebrow="CountriesAPI (GraphQL) · CountryInfoREST (REST)"
        title="Country API Explorer"
        description="Explore stitched GraphQL and REST country APIs through Adobe API Mesh using interactive dropdowns—no manual query typing needed."
      />

      <View padding="size-300" UNSAFE_className="surface-card">
        <div className="api-explorer-controls">
          <Picker
            label="API Option"
            selectedKey={selectedOp}
            onSelectionChange={handleOpChange}
            width="100%"
            isDisabled={loading}
          >
            {COUNTRY_API_OPTIONS.map((option) => (
              <Item key={option.key}>{option.label}</Item>
            ))}
          </Picker>

          {operationMeta.requiresCountry && (
            <ComboBox
              label="Country"
              selectedKey={countries.some((c) => c.code === selectedCountry) ? selectedCountry : null}
              onSelectionChange={handleCountryChange}
              width="100%"
              isDisabled={optionsLoading || loading || countries.length === 0}
              description={optionsLoading ? 'Loading countries from API Mesh...' : `Active code: ${selectedCountry}`}
            >
              {countries.map((country) => (
                <Item key={country.code} textValue={`${country.name} (${country.code})`}>
                  {`${country.emoji ? `${country.emoji} ` : ''}${country.name} (${country.code})`}
                </Item>
              ))}
            </ComboBox>
          )}

          {operationMeta.supportsContinent && (
            <Picker
              label="Continent"
              selectedKey={selectedContinent || 'ALL'}
              onSelectionChange={handleContinentChange}
              width="100%"
              isDisabled={optionsLoading || loading}
            >
              {[
                <Item key="ALL">All Continents</Item>,
                ...continents.map((cont) => (
                  <Item key={cont.code} textValue={`${cont.name} (${cont.countryCount})`}>
                    {`${cont.name} (${cont.countryCount})`}
                  </Item>
                ))
              ]}
            </Picker>
          )}

          <Button
            variant="accent"
            isDisabled={loading}
            onPress={handleRunClick}
            UNSAFE_className="field-aligned-btn"
          >
            {loading ? 'Running...' : 'Run API'}
          </Button>
        </div>
      </View>

      {(optionsError || error) && (
        <InlineAlert variant="negative">
          <Heading>API Request Error</Heading>
          <Content>
            <Flex direction="column" gap="size-150" alignItems="start">
              <Text>{error || optionsError}</Text>
              <Button variant="secondary" onPress={handleRetryAll}>
                Retry
              </Button>
            </Flex>
          </Content>
        </InlineAlert>
      )}

      {isDirty && result && !loading && (
        <InlineAlert variant="info">
          <Heading>Selection Updated</Heading>
          <Content>Click Run API to fetch fresh data for your new selection.</Content>
        </InlineAlert>
      )}

      <ApiResponseTabs
        operation={previewMeta.operation}
        data={result && !isDirty ? (result.rawData ?? result.data ?? null) : null}
        query={previewMeta.query}
        variables={previewMeta.variables}
        elapsedMs={previewMeta.elapsedMs}
        loading={loading}
        error={error}
      >
        {loading ? (
          <CountryViewSkeleton variant={skeletonVariant} rows={6} />
        ) : showIdlePrompt ? (
          <View padding="size-450" UNSAFE_className="country-empty-state">
            <Flex direction="column" alignItems="center" gap="size-125">
              <Heading level={3} margin={0}>Ready to run</Heading>
              <Text UNSAFE_className="muted-copy">
                Choose an API option and country above, then click Run API to fetch live data from API Mesh.
              </Text>
              <Button variant="accent" isDisabled={loading} onPress={handleRunClick}>
                Run API
              </Button>
            </Flex>
          </View>
        ) : (
          <CountryVisualView
            operationKey={resultOpKey || selectedOp}
            data={result?.data || null}
            onSelectCountry={handleBorderCountrySelect}
            onSelectContinent={handleExploreContinent}
          />
        )}
      </ApiResponseTabs>
    </Flex>
  )
}
