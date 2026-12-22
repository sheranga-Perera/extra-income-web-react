import LoadMore from '../components/LoadMore';
import type { PageResponse } from '../api/http';
import { MapPin, SearchX } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import InitialAvatar from '../components/InitialAvatar';
import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { searchIndividuals, IndividualSearchResponse } from '../api/hire';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import ReportButton from '../components/ReportButton';
import Notice from '../components/Notice';
import { GateCard, Meta, MetaGrid, PageContainer, PageHeader } from '../components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

interface HireFilters {
  skills: string;
  location: string;
  profession: string;
}

const initialFilters: HireFilters = {
  skills: '',
  location: '',
  profession: ''
};

const formatSkills = (skills?: string | null) => {
  if (!skills) {
    return [] as string[];
  }
  return skills.split(',').map((skill) => skill.trim()).filter(Boolean);
};

export default function Hire() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [filters, setFilters] = useState<HireFilters>(initialFilters);
  const [results, setResults] = useState<IndividualSearchResponse[]>([]);
  const [meta, setMeta] = useState<PageResponse<unknown> | null>(null);
  const [searchedFilters, setSearchedFilters] = useState<HireFilters>(initialFilters);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canHire = user?.role === 'COMPANY';

  // page > 0 appends ("Load more") using the filters of the last search.
  const loadResults = async (nextFilters: HireFilters, page = 0) => {
    setLoading(true);
    setError(null);
    if (page === 0) {
      setSearchedFilters(nextFilters);
    }
    try {
      const data = await searchIndividuals({
        skills: nextFilters.skills.trim() || undefined,
        location: nextFilters.location.trim() || undefined,
        profession: nextFilters.profession.trim() || undefined
      }, page);
      setResults((prev) => (page === 0 ? data.content : [...prev, ...data.content]));
      setMeta(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('Failed to load candidates.');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || !canHire) {
      setResults([]);
      return;
    }
    loadResults(filters).catch(() => undefined);
  }, [user, canHire]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    if (!user || !canHire) {
      return;
    }
    loadResults(filters).catch(() => undefined);
  };

  const handleClear = () => {
    setFilters(initialFilters);
    if (!user || !canHire) {
      return;
    }
    loadResults(initialFilters).catch(() => undefined);
  };

  if (!user || !canHire) {
    return (
      <GateCard
        title={t('Hire Job Seekers')}
        message={!user
          ? t('Login is required to search for job seekers.')
          : t('Only job provider accounts can search and hire job seekers.')}
      >
        {!user ? (
          <>
            <Button asChild><Link to="/login" state={{ from: '/hire' }}>{t('Login')}</Link></Button>
            <Button asChild variant="outline"><Link to="/">{t('Back to Home')}</Link></Button>
          </>
        ) : (
          <Button asChild variant="outline"><Link to="/jobs">{t('Back to Jobs')}</Link></Button>
        )}
      </GateCard>
    );
  }

  const filterFields: [keyof HireFilters, string, string, string][] = [
    ['skills', 'hireSkills', t('Skills'), t('Comma-separated (e.g., cooking, POS, barista)')],
    ['location', 'hireLocation', t('Location'), t('Colombo, Kandy, Galle')],
    ['profession', 'hireProfession', t('Profession'), t('Cashier, Tutor, Designer')]
  ];

  return (
    <PageContainer>
      <PageHeader
        title={t('Hire Job Seekers')}
        description={t('Search job seekers by skills, location, and profession.')}
        aside={loading ? t('Loading candidates...') : t('{count} candidates', { count: meta?.totalElements ?? results.length })}
      />

      <Card>
        <CardContent>
          <form className="flex flex-col gap-4 md:flex-row md:items-end" onSubmit={handleSearch}>
            <div className="grid flex-1 gap-4 sm:grid-cols-3">
              {filterFields.map(([key, id, label, placeholder]) => (
                <Field key={key}>
                  <FieldLabel htmlFor={id}>{label}</FieldLabel>
                  <Input
                    id={id}
                    placeholder={placeholder}
                    value={filters[key]}
                    onChange={(event) => setFilters((prev) => ({ ...prev, [key]: event.target.value }))}
                  />
                </Field>
              ))}
            </div>
            <div className="flex gap-2">
              <Button type="submit">{t('Search')}</Button>
              <Button variant="outline" type="button" onClick={handleClear}>{t('Clear')}</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error && <Notice error>{t(error)}</Notice>}
      {!loading && !error && results.length === 0 && (
        <EmptyState icon={SearchX} title={t('No matching candidates')}>
          {t('Try adjusting your search filters.')}
        </EmptyState>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {results.map((person) => {
          const skills = formatSkills(person.skills);
          return (
            <Card key={person.id} className="bg-white transition-[box-shadow,border-color] hover:border-amber-200 hover:shadow-md">
              <CardHeader>
                <div className="flex flex-wrap items-start gap-3">
                  <InitialAvatar name={person.fullName} />
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-lg">{person.fullName || t('Unnamed candidate')}</CardTitle>
                    <CardDescription>{person.profession || t('Profession not specified')}</CardDescription>
                  </div>
                  <Badge variant="outline"><MapPin aria-hidden="true" />{person.location || t('Location not specified')}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                {person.bio && <p className="text-sm text-muted-foreground">{person.bio}</p>}
                <MetaGrid>
                  <Meta label={t('Phone')}>{person.phone || t('Not provided')}</Meta>
                  <Meta label={t('Email')}>{person.email || t('Not provided')}</Meta>
                  {person.preferredCategories && <Meta label={t('Preferred categories')}>{person.preferredCategories}</Meta>}
                  {person.preferredSectors && <Meta label={t('Preferred sectors')}>{person.preferredSectors}</Meta>}
                </MetaGrid>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
                      <Badge key={`${person.id}-${skill}`} variant="secondary">{skill}</Badge>
                    ))}
                  </div>
                )}
              </CardContent>
              {person.userId && (
                <CardFooter className="justify-end">
                  <ReportButton targetType="INDIVIDUAL" targetId={person.userId} targetName={person.fullName} />
                </CardFooter>
              )}
            </Card>
          );
        })}
      </div>
      <LoadMore meta={meta} shown={results.length} loading={loading} onMore={() => loadResults(searchedFilters, (meta?.page ?? 0) + 1)} />
    </PageContainer>
  );
}
