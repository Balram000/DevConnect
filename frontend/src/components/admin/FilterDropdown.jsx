const FilterDropdown = ({ label, value, onChange, options = [], className = '' }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    {label && (
      <span className="text-xs font-medium text-secondary-500 dark:text-secondary-400 whitespace-nowrap">
        {label}
      </span>
    )}
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label || 'Filter'}
      className="input py-2 text-sm min-w-[130px]"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

export default FilterDropdown;
