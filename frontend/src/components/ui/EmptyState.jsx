const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card p-10 sm:p-12 text-center">
    {Icon && (
      <div className="w-14 h-14 bg-secondary-100 dark:bg-secondary-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Icon className="w-7 h-7 text-secondary-400 dark:text-secondary-500" />
      </div>
    )}
    <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">{title}</h3>
    {description && (
      <p className="text-sm text-secondary-500 dark:text-secondary-400 mt-1.5 max-w-md mx-auto">
        {description}
      </p>
    )}
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

export default EmptyState;
