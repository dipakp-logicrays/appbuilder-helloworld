import React, { useMemo, useState } from 'react'
import {
  Badge,
  Cell,
  Column,
  Divider,
  Flex,
  Heading,
  Row,
  TableBody,
  TableHeader,
  TableView,
  Text,
  View
} from '@adobe/react-spectrum'
import { normalizeCode } from '../../api/countries'

function EmptyState ({ message = 'No data available for this selection.' }) {
  return (
    <View padding="size-400" UNSAFE_className="country-empty-state">
      <Flex direction="column" alignItems="center" gap="size-100">
        <Heading level={3} margin={0}>No results</Heading>
        <Text UNSAFE_className="muted-copy">{message}</Text>
      </Flex>
    </View>
  )
}

function BorderChips ({ borders = [], onSelectCountry }) {
  if (!Array.isArray(borders) || borders.length === 0) {
    return (
      <Text UNSAFE_className="muted-copy">No land borders (island or territory).</Text>
    )
  }

  return (
    <Flex gap="size-100" wrap>
      {borders.map((border, idx) => {
        const code = normalizeCode(border?.countryCode)
        const label = border?.commonName || code || `Border ${idx + 1}`
        if (!code || !onSelectCountry) {
          return (
            <Badge key={`${code || label}-${idx}`} variant="neutral">
              {label}{code ? ` (${code})` : ''}
            </Badge>
          )
        }
        return (
          <button
            key={`${code}-${idx}`}
            type="button"
            className="country-border-chip"
            onClick={() => onSelectCountry(code)}
            aria-label={`View ${label} (${code})`}
          >
            <span>{label}</span>
            <span className="country-border-code">{code}</span>
          </button>
        )
      })}
    </Flex>
  )
}

function FactTile ({ label, value }) {
  return (
    <div className="country-fact-tile">
      <span className="product-fact-label">{label}</span>
      <span className="product-fact-value">{value || '—'}</span>
    </div>
  )
}

function CountryProfileCard ({ country, countryInfo, onSelectCountry }) {
  if (!country && !countryInfo) {
    return <EmptyState message="Country details were not returned for the selected code." />
  }

  const displayName = country?.name || countryInfo?.commonName || country?.code || countryInfo?.countryCode || 'Country'
  const code = normalizeCode(country?.code || countryInfo?.countryCode)
  const officialName = countryInfo?.officialName || ''
  const nativeName = country?.native || countryInfo?.nativeName || ''
  const languages = Array.isArray(country?.languages) ? country.languages.filter(Boolean) : []
  const states = Array.isArray(country?.states) ? country.states.filter(Boolean) : []

  return (
    <div className="country-profile-card">
      <Flex alignItems="center" gap="size-200" wrap>
        {country?.emoji && (
          <span className="country-flag-emoji" aria-hidden="true">{country.emoji}</span>
        )}
        <Flex direction="column" gap="size-50" flex={1}>
          <Flex alignItems="center" gap="size-100" wrap>
            <Heading level={2} margin={0} UNSAFE_className="section-heading">
              {displayName}
            </Heading>
            {code && <Badge variant="info">{code}</Badge>}
            {country?.continent?.name && (
              <Badge variant="purple">{country.continent.name}</Badge>
            )}
            {!country?.continent?.name && countryInfo?.region && (
              <Badge variant="seafoam">{countryInfo.region}</Badge>
            )}
          </Flex>
          {(officialName || nativeName) && (
            <Text UNSAFE_className="muted-copy">
              {officialName && <span>{officialName}</span>}
              {officialName && nativeName ? ' · ' : ''}
              {nativeName && <span>Native: {nativeName}</span>}
            </Text>
          )}
        </Flex>
      </Flex>

      <div className="country-facts-grid">
        <FactTile label="Capital" value={country?.capital} />
        <FactTile label="Currency" value={country?.currency} />
        <FactTile label="Phone Code" value={country?.phone ? `+${country.phone}` : ''} />
        <FactTile label="Continent / Region" value={country?.continent?.name || countryInfo?.region} />
        {countryInfo?.officialName && (
          <FactTile label="Official Name" value={countryInfo.officialName} />
        )}
        {country?.awsRegion && (
          <FactTile label="AWS Region" value={country.awsRegion} />
        )}
      </div>

      {languages.length > 0 && (
        <Flex direction="column" gap="size-75">
          <Divider size="S" />
          <span className="product-subsection-title">Languages ({languages.length})</span>
          <Flex gap="size-75" wrap>
            {languages.map((lang) => (
              <Badge key={lang.code || lang.name} variant="neutral">
                {lang.name}{lang.native ? ` (${lang.native})` : ''}{lang.rtl ? ' · RTL' : ''}
              </Badge>
            ))}
          </Flex>
        </Flex>
      )}

      {countryInfo && (
        <Flex direction="column" gap="size-75">
          <Divider size="S" />
          <span className="product-subsection-title">
            Border Countries ({Array.isArray(countryInfo.borders) ? countryInfo.borders.length : 0})
          </span>
          <BorderChips borders={countryInfo.borders} onSelectCountry={onSelectCountry} />
        </Flex>
      )}

      {states.length > 0 && (
        <Flex direction="column" gap="size-75">
          <Divider size="S" />
          <span className="product-subsection-title">
            States / Provinces ({states.length})
          </span>
          <Flex gap="size-75" wrap>
            {states.map((st, idx) => (
              <span key={`${st.code || st.name}-${idx}`} className="product-option-chip">
                {st.name}{st.code ? ` (${st.code})` : ''}
              </span>
            ))}
          </Flex>
        </Flex>
      )}
    </div>
  )
}

function CountriesTable ({ countries = [], onSelectCountry }) {
  const [filterText, setFilterText] = useState('')
  const [limit, setLimit] = useState(50)

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase()
    if (!q) {
      return countries
    }
    return countries.filter((c) => (
      String(c?.name || '').toLowerCase().includes(q) ||
      String(c?.code || '').toLowerCase().includes(q) ||
      String(c?.capital || '').toLowerCase().includes(q) ||
      String(c?.currency || '').toLowerCase().includes(q)
    ))
  }, [countries, filterText])

  if (!Array.isArray(countries) || countries.length === 0) {
    return <EmptyState message="No countries were returned for this continent." />
  }

  const visible = filtered.slice(0, limit)

  return (
    <Flex direction="column" gap="size-175">
      <div className="country-table-toolbar">
        <input
          type="search"
          className="command-search-input"
          aria-label="Filter countries table"
          placeholder="Filter by name, code, capital, or currency..."
          value={filterText}
          onChange={(e) => {
            setFilterText(e.target.value)
            setLimit(50)
          }}
        />
        <Text UNSAFE_className="muted-copy">
          Showing {visible.length} of {filtered.length} countries
        </Text>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message={`No countries match "${filterText}".`} />
      ) : (
        <>
          <TableView aria-label="Countries list" density="regular" overflowMode="wrap">
            <TableHeader>
              <Column key="country" isRowHeader>Country</Column>
              <Column key="code">Code</Column>
              <Column key="capital">Capital</Column>
              <Column key="currency">Currency</Column>
              <Column key="phone">Phone</Column>
              <Column key="continent">Continent</Column>
            </TableHeader>
            <TableBody>
              {visible.map((country) => {
                const code = normalizeCode(country.code)
                return (
                  <Row key={code || country.name}>
                    <Cell>
                      {onSelectCountry && code ? (
                        <button
                          type="button"
                          className="country-table-link"
                          onClick={() => onSelectCountry(code)}
                        >
                          {country.emoji ? `${country.emoji} ` : ''}{country.name}
                        </button>
                      ) : (
                        `${country.emoji ? `${country.emoji} ` : ''}${country.name}`
                      )}
                    </Cell>
                    <Cell><code>{code}</code></Cell>
                    <Cell>{country.capital || '—'}</Cell>
                    <Cell>{country.currency || '—'}</Cell>
                    <Cell>{country.phone ? `+${country.phone}` : '—'}</Cell>
                    <Cell>{country.continent?.name || '—'}</Cell>
                  </Row>
                )
              })}
            </TableBody>
          </TableView>

          {filtered.length > visible.length && (
            <Flex justifyContent="center">
              <button
                type="button"
                className="filter-quick-chip"
                onClick={() => setLimit((prev) => prev + 50)}
              >
                Show {Math.min(50, filtered.length - visible.length)} more countries
              </button>
            </Flex>
          )}
        </>
      )}
    </Flex>
  )
}

function ContinentsGrid ({ continents = [], onSelectContinent }) {
  if (!Array.isArray(continents) || continents.length === 0) {
    return <EmptyState message="No continents were returned by API Mesh." />
  }

  return (
    <div className="continents-grid">
      {continents.map((cont) => {
        const contCode = normalizeCode(cont.code)
        const count = Array.isArray(cont.countries) ? cont.countries.length : 0
        const sample = (cont.countries || []).slice(0, 6)
        return (
          <div key={contCode || cont.name} className="surface-card continent-card">
            <Flex justifyContent="space-between" alignItems="center" gap="size-100">
              <Heading level={3} margin={0} UNSAFE_className="section-heading">
                {cont.name}
              </Heading>
              <Badge variant="indigo">{contCode}</Badge>
            </Flex>
            <Text UNSAFE_className="muted-copy">
              {count} {count === 1 ? 'country' : 'countries'}
            </Text>
            <Flex gap="size-75" wrap>
              {sample.map((c) => (
                <Badge key={c.code} variant="neutral">
                  {c.emoji ? `${c.emoji} ` : ''}{c.code}
                </Badge>
              ))}
              {count > sample.length && (
                <Badge variant="seafoam">+{count - sample.length}</Badge>
              )}
            </Flex>
            {onSelectContinent && contCode && (
              <button
                type="button"
                className="filter-more-btn"
                onClick={() => onSelectContinent(contCode)}
              >
                Explore countries in {cont.name} →
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function CountryVisualView ({
  operationKey,
  data,
  onSelectCountry,
  onSelectContinent
}) {
  if (!data) {
    return <EmptyState />
  }

  if (operationKey === 'combined') {
    return (
      <CountryProfileCard
        country={data.country}
        countryInfo={data.countryInfo}
        onSelectCountry={onSelectCountry}
      />
    )
  }

  if (operationKey === 'countryDetails') {
    return (
      <CountryProfileCard
        country={data.country}
        onSelectCountry={onSelectCountry}
      />
    )
  }

  if (operationKey === 'countryInfoRest') {
    return (
      <CountryProfileCard
        countryInfo={data.countryInfo}
        onSelectCountry={onSelectCountry}
      />
    )
  }

  if (operationKey === 'allCountries') {
    return (
      <CountriesTable
        countries={data.countries}
        onSelectCountry={onSelectCountry}
      />
    )
  }

  if (operationKey === 'continents') {
    return (
      <ContinentsGrid
        continents={data.continents}
        onSelectContinent={onSelectContinent}
      />
    )
  }

  return <EmptyState />
}
