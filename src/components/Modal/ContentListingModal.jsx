import React from "react";
import "./MirrorListingModal.css";

const ContentListingModal = ({ isOpen, onClose, children }) => {
  if (!isOpen) return null;

  return (
    <div className="ml-drawer-overlay" onClick={onClose}>
      <div className="ml-drawer-panel relative p-6 flex flex-col" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} title="Close">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="overflow-y-auto flex-1 pr-1">
          {children}
        </div>
      </div>
    </div>
  );
};

export default ContentListingModal;
