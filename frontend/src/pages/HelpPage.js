import React from 'react';

const HelpPage = () => {
  const emergencyContacts = [
    {
      name: "National Suicide Prevention Helpline",
      phone: "9152987821",
      available: "24/7",
      description: "Free, confidential emotional support"
    },
    {
      name: "Samaritans Mumbai",
      phone: "9152987821",
      available: "24/7",
      description: "Emotional support helpline"
    },
    {
      name: "Vandrevala Foundation",
      phone: "18602662345",
      available: "24/7",
      description: "Mental health helpline"
    }
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Get Help Now
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          If you're in crisis or need immediate support, these resources are available 24/7.
        </p>
      </div>

      {/* Crisis Warning */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center space-x-3 mb-4">
          <div className="text-3xl">🚨</div>
          <div>
            <h2 className="text-xl font-semibold text-red-900">
              Crisis Support Available
            </h2>
            <p className="text-red-700">
              You are not alone. Help is available right now.
            </p>
          </div>
        </div>
      </div>

      {/* Emergency Contacts */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {emergencyContacts.map((contact, index) => (
          <div key={index} className="card p-6">
            <div className="text-4xl mb-4 text-center">📞</div>
            <h3 className="font-semibold text-lg text-gray-900 mb-2">
              {contact.name}
            </h3>
            <p className="text-gray-600 mb-4">
              {contact.description}
            </p>
            <div className="space-y-2">
              <a
                href={`tel:${contact.phone}`}
                className="block text-center btn-primary w-full"
              >
                {contact.phone}
              </a>
              <div className="text-center text-sm text-green-600">
                Available {contact.available}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Disclaimer */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="font-semibold text-gray-900 mb-2">
          Important Notice
        </h3>
        <p className="text-gray-600">
          MannMitra is not a substitute for professional medical care, diagnosis, or treatment.
          If you are experiencing a medical emergency, please call emergency services immediately.
        </p>
      </div>
    </div>
  );
};

export default HelpPage;