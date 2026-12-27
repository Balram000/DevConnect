const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-xs rounded-lg',
  sm: 'w-9 h-9 text-sm rounded-xl',
  md: 'w-11 h-11 text-base rounded-xl',
  lg: 'w-14 h-14 text-lg rounded-2xl',
  xl: 'w-28 h-28 sm:w-32 sm:h-32 text-3xl sm:text-4xl rounded-2xl',
};

const Avatar = ({
  src,
  name = '',
  size = 'md',
  online = false,
  className = '',
  alt = '',
}) => {
  const initial = (name || '?').trim().charAt(0).toUpperCase();
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      {src ? (
        <img
          src={src}
          alt={alt || name}
          loading="lazy"
          className={`${sizeClass} object-cover border border-secondary-200 dark:border-secondary-700 bg-secondary-100 dark:bg-secondary-800`}
        />
      ) : (
        <div
          className={`${sizeClass} bg-primary-600 dark:bg-primary-500 text-white font-semibold flex items-center justify-center select-none`}
        >
          {initial}
        </div>
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-secondary-900 rounded-full"
        />
      )}
    </div>
  );
};

export default Avatar;
