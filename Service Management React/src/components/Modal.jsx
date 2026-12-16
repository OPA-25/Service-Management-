import React from 'react';

export default function Modal({ open, title, onClose, size = 'lg', children, footer }) {
  if (!open) return null;
  return (
    <div className="modal d-block" style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1060 }}>
      <div className={`modal-dialog modal-${size} modal-dialog-scrollable`}>
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header bg-light">
            <h5 className="modal-title fw-bold text-dark">{title}</h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>
          <div className="modal-body">{children}</div>
          {footer && <div className="modal-footer bg-light">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
