"""
AI Risk Assessment Service - Main Flask Application
"""
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os

from app.routes.assessment import assessment_bp

# Load environment variables
load_dotenv()

def create_app():
    """Application factory"""
    app = Flask(__name__)

    # Enable CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:3000", "http://localhost:5002"],
            "methods": ["GET", "POST", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })

    # Register blueprints
    app.register_blueprint(assessment_bp, url_prefix='/api/ai')

    # Root endpoint
    @app.route('/')
    def index():
        return {
            "service": "AI Risk Assessment Service",
            "version": "1.0.0",
            "status": "running",
            "endpoints": {
                "health": "/api/ai/health",
                "assess_risk": "/api/ai/assess-risk",
                "assess_diabetes": "/api/ai/assess-diabetes",
                "assess_cardiovascular": "/api/ai/assess-cardiovascular"
            }
        }

    return app


if __name__ == '__main__':
    app = create_app()

    port = int(os.getenv('PORT', 5001))
    host = os.getenv('HOST', '0.0.0.0')
    debug = os.getenv('DEBUG', 'True').lower() == 'true'

    print("=" * 60)
    print("🤖 AI Risk Assessment Service")
    print("=" * 60)
    print(f"🚀 Server running on port {port}")
    print(f"🌍 URL: http://localhost:{port}/api/ai")
    print("=" * 60)

    app.run(host=host, port=port, debug=debug)
