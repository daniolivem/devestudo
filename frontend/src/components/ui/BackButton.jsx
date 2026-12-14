import Button from './Button';

export default function BackButton({ label = 'Voltar', className = '', ...props }) {
  return (
    <Button
      {...props}
      className={`back-button ${className}`.trim()}
      aria-label={label}
      title={label}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
      </svg>
    </Button>
  );
}
