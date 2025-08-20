# main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ValidationError
import joblib
import pandas as pd
import uvicorn
import numpy as np # It is a good practice to import all the used packages in the beginning of the code
from fastapi.middleware.cors import CORSMiddleware # Import the CORS middleware
from typing import Optional, Union # Import Optional and Union for nullable types

# Initialize the FastAPI application
app = FastAPI(
    title="Heart Disease Predictor API",
    description="An API to predict heart disease using a pre-trained machine learning model.",
    version="1.0.0"
)

# Configure CORS middleware
# This is a critical step to allow the React frontend to communicate with the FastAPI backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Adjust this to your React app's host and port
    allow_credentials=True,
    allow_methods=["*"],  # Allows all HTTP methods (POST, GET, etc.)
    allow_headers=["*"],  # Allows all headers
)

# Pydantic model for data validation
# This defines the expected structure and types of the request body
class HeartDiseaseData(BaseModel):
    # Make numerical fields optional by using Union[Type, None]
    Age: Optional[int] = None
    Sex: str
    RestingBP: Optional[float] = None
    Cholesterol: Optional[float] = None
    FastingBS: Optional[int] = None
    MaxHR: Optional[int] = None
    Oldpeak: Optional[float] = None
    ChestPainType: str
    RestingECG: str
    ExerciseAngina: str
    ST_Slope: str

# Load the trained model, scaler, and columns list
try:
    model = joblib.load('KNN_heart.pkl')
    scaler = joblib.load('scaler.pkl')
    model_columns = joblib.load('columns.pkl')
    print("Model, scaler, and columns loaded successfully.")
except FileNotFoundError:
    print("Error: Required files not found. Please ensure 'KNN_heart.pkl', 'scaler.pkl', and 'columns.pkl' are in the same directory.")
    exit()

@app.post("/predict")
async def predict(data: HeartDiseaseData):
    """
    Accepts patient data and returns a heart disease prediction.
    - **data**: JSON object containing all the required features.
    """
    try:
        # Convert the Pydantic model to a dictionary
        input_data_dict = data.model_dump()
        
        # Replace None values with 0 for numerical features
        for key in ['Age', 'RestingBP', 'Cholesterol', 'FastingBS', 'MaxHR', 'Oldpeak']:
            if input_data_dict.get(key) is None:
                input_data_dict[key] = 0

        # Manually create a feature dictionary with all expected columns
        processed_data = {
            'Age': input_data_dict['Age'],
            'RestingBP': input_data_dict['RestingBP'],
            'Cholesterol': input_data_dict['Cholesterol'],
            'FastingBS': input_data_dict['FastingBS'],
            'MaxHR': input_data_dict['MaxHR'],
            'Oldpeak': input_data_dict['Oldpeak'],
            'Sex_M': 1 if input_data_dict['Sex'] == 'M' else 0,
            'ChestPainType_ATA': 1 if input_data_dict['ChestPainType'] == 'ATA' else 0,
            'ChestPainType_NAP': 1 if input_data_dict['ChestPainType'] == 'NAP' else 0,
            'ChestPainType_TA': 1 if input_data_dict['ChestPainType'] == 'TA' else 0,
            'RestingECG_Normal': 1 if input_data_dict['RestingECG'] == 'Normal' else 0,
            'RestingECG_ST': 1 if input_data_dict['RestingECG'] == 'ST' else 0,
            'ExerciseAngina_Y': 1 if input_data_dict['ExerciseAngina'] == 'Y' else 0,
            'ST_Slope_Flat': 1 if input_data_dict['ST_Slope'] == 'Flat' else 0,
            'ST_Slope_Up': 1 if input_data_dict['ST_Slope'] == 'Up' else 0
        }
        
        # Create a DataFrame from the feature vector, ensuring correct column order
        input_df = pd.DataFrame([processed_data], columns=model_columns)

        # Scale the numerical data using the loaded scaler
        scaled_data = scaler.transform(input_df)
        
        # Make the prediction
        prediction = model.predict(scaled_data)
        
        # Return the prediction result as JSON
        return {"prediction": int(prediction[0])}

    except ValidationError as e:
        # Handle Pydantic validation errors
        raise HTTPException(status_code=422, detail=e.errors())
    except Exception as e:
        # Handle any other server-side errors
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == '__main__':
    # Use uvicorn to run the FastAPI application
    uvicorn.run(app, host="127.0.0.1", port=5000)
