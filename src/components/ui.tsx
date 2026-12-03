import { useEffect, useRef, type ReactNode } from 'react'
import {
  ChevronDown,
  CircleHelp,
  Database,
  ExternalLink,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { companyName, contactLinks } from '../services/business'
import { key } from '../services/prospect-loader'
import type { Company, Overlay } from '../schemas/prospect'

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((v) => v.charAt(0).toUpperCase())
    .join('')
export function Avatar({ name, index }: { name: string; index?: number }) {
  const hue = index ?? [...name].reduce((sum, c) => sum + c.charCodeAt(0), 0)
  return (
    <span className={'avatar avatar-' + (hue % 5)} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
export function Badge({
  children,
  tone,
}: {
  children?: ReactNode
  tone?: string
}) {
  const value = typeof children === 'string' ? key(children) : ''
  const color =
    tone ??
    (['alta', 'em negociacao', 'aguardando validacao', 'em revisao'].includes(
      value,
    )
      ? 'amber'
      : [
            'critica',
            'inativa',
            'indisponivel',
            'descartada',
            'perdido',
          ].includes(value)
        ? 'red'
        : ['ativa', 'validada', 'fechado', 'disponivel', 'validado'].includes(
              value,
            )
          ? 'green'
          : ['media', 'contato realizado', 'pronto para contato'].includes(
                value,
              )
            ? 'blue'
            : value === 'proposta enviada'
              ? 'purple'
              : 'neutral')
  return (
    <span className={'badge ' + color}>
      <i />
      {children ?? '—'}
    </span>
  )
}
export function Empty({
  title = 'Nenhum registro encontrado',
  text,
  action,
}: {
  title?: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <Database size={25} />
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}
export function SectionHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="section-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  )
}
export function PanelHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="panel-header">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  )
}
export function Select({
  label,
  value,
  options,
  onChange,
  empty,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (v: string) => void
  empty?: string
}) {
  return (
    <label className="select-wrap">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {empty && <option value="">{empty}</option>}
        {options.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown size={13} />
    </label>
  )
}
export function IconButton({
  label,
  children,
  onClick,
  className = '',
  disabled = false,
}: {
  label: string
  children: ReactNode
  onClick: () => void
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={'icon-button ' + className}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="modal panel"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal-header">
        <h2>{title}</h2>
        <IconButton label="Fechar" onClick={close}>
          <X size={17} />
        </IconButton>
      </div>
      <div className="modal-content">{children}</div>
    </dialog>
  )
}
export function Info({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="inform">
      <CircleHelp size={16} />
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </div>
  )
}
const contactIcons = {
  Site: Globe,
  Instagram,
  'E-mail': Mail,
  WhatsApp: MessageCircle,
  Telefone: Phone,
  'Google Maps': MapPin,
}
export function ContactLinks({
  company,
  overlay,
  compact = false,
}: {
  company: Company
  overlay?: Overlay
  compact?: boolean
}) {
  return (
    <div className="actions quick-links">
      {contactLinks(company, overlay).map(({ label, url }) => {
        const Icon =
          contactIcons[label as keyof typeof contactIcons] ?? ExternalLink
        return (
          <a
            key={label}
            className={compact ? 'icon-button' : 'button'}
            href={url}
            target={/^https?:/.test(url) ? '_blank' : undefined}
            rel="noopener noreferrer"
            title={label}
            aria-label={label}
          >
            <Icon size={15} />
            {!compact && label}
          </a>
        )
      })}
    </div>
  )
}
export function CompanyLink({
  company,
  subtitle,
  index,
}: {
  company: Company
  subtitle?: string
  index?: number
}) {
  const name = companyName(company)
  return (
    <Link
      className="company-link"
      to={'/empresas/' + encodeURIComponent(company.id)}
    >
      <Avatar name={name} index={index} />
      <span>
        <strong>{name}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
    </Link>
  )
}
export function Fields({ values }: { values: [string, ReactNode][] }) {
  return (
    <dl className="fields">
      {values.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
export function JsonCode({ value }: { value: unknown }) {
  const token =
    /("(?:\\.|[^"\\])*"\s*:?)|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g
  const raw = JSON.stringify(value, null, 2) ?? ''
  let start = 0
  const parts: ReactNode[] = []
  for (const match of raw.matchAll(token)) {
    parts.push(raw.slice(start, match.index))
    const type = match[1]?.endsWith(':')
      ? 'key'
      : match[1]
        ? 'string'
        : 'literal'
    parts.push(
      <span className={'json-' + type} key={match.index}>
        {match[0]}
      </span>,
    )
    start = match.index + match[0].length
  }
  parts.push(raw.slice(start))
  return <pre className="json-code">{parts}</pre>
}
export async function copyText(value: string) {
  await navigator.clipboard.writeText(value)
}
