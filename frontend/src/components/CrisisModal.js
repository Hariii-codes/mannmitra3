import React from 'react';

const CrisisModal = ({ isOpen, onClose, crisisData, onGetHelp }) => {
  const handleGetHelp = () => {
    onClose();
    if (onGetHelp) onGetHelp();
  };

  const handleCallHotline = (phone) => {
    window.open(`tel:${phone}`);
  };

  const resources = crisisData?.recommendations?.[0]?.resources || [
    { name: 'AASRA', phone: '91-22-27546669', availability: '24x7' },
    { name: 'Vandrevala Foundation', phone: '91-22-24444444', availability: '24x7' },
    { name: 'National Suicide Prevention Helpline', phone: '9152987821', availability: '24x7' }
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Warning Icon */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.82 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            You Deserve Support
          </h2>
          <p className="text-gray-600">
            We've noticed you might be going through a difficult time. It's brave to reach out, and help is available.
          </p>
        </div>

        {/* Message */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-blue-800 text-sm">
            <strong>Important:</strong> Your mental health matters. Speaking with a professional counselor or helpline can provide immediate support and guidance.
          </p>
        </div>

        {/* Emergency Resources */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">24/7 Helplines</h3>
          <div className="space-y-2">
            {resources.map((resource, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{resource.name}</p>
                  <p className="text-sm text-gray-600">{resource.availability}</p>
                </div>
                <button
                  onClick={() => handleCallHotline(resource.phone)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  Call {resource.phone}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Supportive Message */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-yellow-800 text-sm">
            <strong>Remember:</strong> You are not alone. Many people find relief by talking to someone who understands. Taking this step shows great strength.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3">
          <button
            onClick={handleGetHelp}
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Get More Resources
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors font-medium"
          >
            I'll Think About It
          </button>
        </div>

        {/* Disclaimer */}
        <p className="text-xs text-gray-500 text-center mt-4">
          If you're in immediate danger, please call emergency services or go to your nearest hospital.
        </p>
      </div>
    </div>
  );
};

export default CrisisModal;