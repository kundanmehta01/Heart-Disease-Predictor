import { useState } from 'react'
import './App.css'


// Main App component which contains the entire application logic and UI
const App = () => {
    // State to manage the form inputs
    const [formData, setFormData] = useState({
        Age: '',
        Sex: '',
        RestingBP: '',
        Cholesterol: '',
        FastingBS: '',
        MaxHR: '',
        Oldpeak: '',
        ChestPainType: '',
        RestingECG: '',
        ExerciseAngina: '',
        ST_Slope: ''
    });

    // State to manage the UI's status (e.g., loading, prediction result)
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Handles changes to form inputs and updates the state
    const handleInputChange = (e) => {
        const { id, value } = e.target;
        setFormData(prevData => ({
            ...prevData,
            [id]: value
        }));
    };

    // Handles the form submission
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setPrediction(null);

        // Map form data to the payload, converting empty strings to null for the backend
        const payload = {
            'Age': formData.Age !== '' ? parseFloat(formData.Age) : null,
            'RestingBP': formData.RestingBP !== '' ? parseFloat(formData.RestingBP) : null,
            'Cholesterol': formData.Cholesterol !== '' ? parseFloat(formData.Cholesterol) : null,
            'FastingBS': formData.FastingBS !== '' ? parseInt(formData.FastingBS) : null,
            'MaxHR': formData.MaxHR !== '' ? parseFloat(formData.MaxHR) : null,
            'Oldpeak': formData.Oldpeak !== '' ? parseFloat(formData.Oldpeak) : null,
            'Sex': formData.Sex,
            'ChestPainType': formData.ChestPainType,
            'RestingECG': formData.RestingECG,
            'ExerciseAngina': formData.ExerciseAngina,
            'ST_Slope': formData.ST_Slope,
        };
        
        // Define the full URL to the FastAPI backend
        const backendUrl = 'http://127.0.0.1:5000/predict';

        // --- API Call with Exponential Backoff ---
        const maxRetries = 5;
        const baseDelay = 1000; // 1 second

        const callApiWithRetry = async (retries = 0) => {
            try {
                // Now, the fetch call uses the full URL
                const response = await fetch(backendUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    if (response.status === 429 && retries < maxRetries) {
                        const delay = baseDelay * Math.pow(2, retries);
                        await new Promise(resolve => setTimeout(resolve, delay));
                        return callApiWithRetry(retries + 1);
                    }
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }

                const result = await response.json();
                setPrediction(result.prediction);

            } catch (err) {
                console.error("Prediction failed:", err);
                setError("An error occurred during prediction. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        callApiWithRetry();
    };

    // Conditional rendering for the prediction result display
    const renderResult = () => {
        if (loading) {
            return (
                <div id="loading" className="text-center p-6 mb-8">
                    <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
                    </div>
                    <p className="text-gray-500 mt-4">Predicting...</p>
                </div>
            );
        }
        if (error) {
            return (
                <div id="result-container" className="text-center p-6 mb-8 rounded-lg bg-red-100 text-red-800">
                    <h2 id="result-text" className="text-3xl font-bold">Error</h2>
                    <p id="result-message" className="text-gray-600 mt-2">{error}</p>
                </div>
            );
        }
        if (prediction !== null) {
            if (prediction === 1) {
                return (
                    <div id="result-container" className="text-center p-6 mb-8 rounded-lg bg-red-50 text-red-800">
                        <h2 id="result-text" className="text-3xl font-bold">Prediction: Heart Disease Detected</h2>
                        <p id="result-message" className="text-gray-600 mt-2">Based on the provided data, the model predicts the presence of heart disease. Please consult a medical professional.</p>
                    </div>
                );
            } else {
                return (
                    <div id="result-container" className="text-center p-6 mb-8 rounded-lg bg-green-50 text-green-800">
                        <h2 id="result-text" className="text-3xl font-bold">Prediction: No Heart Disease</h2>
                        <p id="result-message" className="text-gray-600 mt-2">Based on the provided data, the model predicts no presence of heart disease. Remember to maintain a healthy lifestyle!</p>
                    </div>
                );
            }
        }
        return null;
    };

    return (
        <div className="bg-gray-100 flex items-center justify-center min-h-screen p-4">
            <div className="container bg-white p-8 rounded-2xl shadow-xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-extrabold text-gray-800 mb-2">Heart Disease Predictor</h1>
                    <p className="text-gray-500 max-w-2xl mx-auto">Enter your health metrics below and we'll use a machine learning model to predict the likelihood of heart disease.</p>
                </div>

                {renderResult()}

                <form id="prediction-form" onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="Age" className="block text-sm font-medium text-gray-700">Age</label>
                            <input type="number" id="Age" value={formData.Age} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                        </div>
                        <div>
                            <label htmlFor="Sex" className="block text-sm font-medium text-gray-700">Sex</label>
                            <select id="Sex" value={formData.Sex} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select Sex</option>
                                <option value="M">Male</option>
                                <option value="F">Female</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="RestingBP" className="block text-sm font-medium text-gray-700">Resting Blood Pressure (RestingBP)</label>
                            <input type="number" id="RestingBP" value={formData.RestingBP} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                        </div>
                        <div>
                            <label htmlFor="Cholesterol" className="block text-sm font-medium text-gray-700">Cholesterol</label>
                            <input type="number" id="Cholesterol" value={formData.Cholesterol} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                        </div>
                        <div>
                            <label htmlFor="FastingBS" className="block text-sm font-medium text-gray-700">Fasting Blood Sugar (FastingBS)</label>
                            <select id="FastingBS" value={formData.FastingBS} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select FastingBS</option>
                                <option value="0">BS {'<='} 120 mg/dl</option>
                                <option value="1">BS {'>'} 120 mg/dl</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="MaxHR" className="block text-sm font-medium text-gray-700">Maximum Heart Rate (MaxHR)</label>
                            <input type="number" id="MaxHR" value={formData.MaxHR} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                        </div>
                        <div>
                            <label htmlFor="Oldpeak" className="block text-sm font-medium text-gray-700">Oldpeak</label>
                            <input type="number" step="0.1" id="Oldpeak" value={formData.Oldpeak} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border" />
                        </div>
                        <div>
                            <label htmlFor="ChestPainType" className="block text-sm font-medium text-gray-700">Chest Pain Type</label>
                            <select id="ChestPainType" value={formData.ChestPainType} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select Type</option>
                                <option value="ASY">ASY (Asymptomatic)</option>
                                <option value="ATA">ATA (Atypical Angina)</option>
                                <option value="NAP">NAP (Non-Anginal Pain)</option>
                                <option value="TA">TA (Typical Angina)</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="RestingECG" className="block text-sm font-medium text-gray-700">Resting ECG</label>
                            <select id="RestingECG" value={formData.RestingECG} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select ECG Result</option>
                                <option value="Normal">Normal</option>
                                <option value="ST">ST-T wave abnormality</option>
                                <option value="LVH">LVH (Left Ventricular Hypertrophy)</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="ExerciseAngina" className="block text-sm font-medium text-gray-700">Exercise-induced Angina</label>
                            <select id="ExerciseAngina" value={formData.ExerciseAngina} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select Angina Status</option>
                                <option value="Y">Yes</option>
                                <option value="N">No</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="ST_Slope" className="block text-sm font-medium text-gray-700">ST Slope</label>
                            <select id="ST_Slope" value={formData.ST_Slope} onChange={handleInputChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border">
                                <option value="">Select ST Slope</option>
                                <option value="Up">Up-sloping</option>
                                <option value="Flat">Flat</option>
                                <option value="Down">Down-sloping</option>
                            </select>
                        </div>
                    </div>

                    <div className="mt-6">
                        <button type="submit" className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                            Predict
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default App;
