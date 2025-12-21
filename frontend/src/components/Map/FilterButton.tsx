import React from 'react';
import { Filter } from 'lucide-react';

interface FilterButtonProps {
  onClick: () => void;
  filterCount: number;
}

export const FilterButton: React.FC<FilterButtonProps> = ({ onClick, filterCount }) => {
  return (
    <button
      onClick={onClick}
      className="filter-toggle-btn"
    >
      <Filter size={18} />
      <span>Filters</span>
      {filterCount > 0 && (
        <span className="filter-count-badge">{filterCount}</span>
      )}
    </button>
  );
};