#!/usr/bin/env python3
"""
Rocket Resume Backend API Testing Suite
Tests all major API endpoints and functionality
"""
import requests
import sys
import json
from datetime import datetime

class RocketResumeAPITester:
    def __init__(self, base_url="https://rocketresume.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.resume_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.session = requests.Session()

    def log(self, message, level="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        self.log(f"Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - {name} - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                self.log(f"❌ FAILED - {name} - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json().get('detail', 'No error detail')
                    self.log(f"   Error: {error_detail}")
                except:
                    self.log(f"   Response: {response.text[:200]}")
                
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "endpoint": endpoint
                })
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log(f"❌ FAILED - {name} - Network Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e),
                "endpoint": endpoint
            })
            return False, {}

    def test_api_root(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_public_endpoints(self):
        """Test public endpoints"""
        self.log("=== Testing Public Endpoints ===")
        
        # Public stats
        self.run_test("Public Stats", "GET", "public/stats", 200)
        
        # Public banners
        self.run_test("Public Banners", "GET", "public/banners", 200)
        
        # Resume sectors
        self.run_test("Resume Sectors", "GET", "resumes/sectors", 200)
        
        # Resume templates
        self.run_test("Resume Templates", "GET", "resumes/templates", 200)
        
        # Knowledge categories
        self.run_test("Knowledge Categories", "GET", "knowledge/categories", 200)
        
        # Pricing
        self.run_test("Pricing Tiers", "GET", "payments/pricing", 200)

    def test_quick_login(self):
        """Test quick login functionality"""
        self.log("=== Testing Quick Login ===")
        
        success, response = self.run_test(
            "Quick Test Login",
            "POST",
            "auth/quick-login",
            200
        )
        
        if success and response.get('token'):
            self.token = response['token']
            self.user_id = response.get('user', {}).get('user_id')
            self.log(f"✅ Quick login successful, token acquired")
            return True
        else:
            self.log("❌ Quick login failed - no token received")
            return False

    def test_super_admin_login(self):
        """Test super admin login"""
        self.log("=== Testing Super Admin Login ===")
        
        success, response = self.run_test(
            "Super Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@rocketresume.com", "password": "admin123"}
        )
        
        if success and response.get('token'):
            # Store current token for later restoration
            self.quick_token = self.token
            self.token = response['token']
            self.log(f"✅ Super admin login successful")
            return True
        else:
            self.log("❌ Super admin login failed")
            return False

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        if not self.token:
            self.log("❌ Skipping auth tests - no token available")
            return
            
        self.log("=== Testing Authentication Endpoints ===")
        
        # Get current user
        self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_resume_operations(self):
        """Test resume CRUD operations"""
        if not self.token:
            self.log("❌ Skipping resume tests - no token available")
            return
            
        self.log("=== Testing Resume Operations ===")
        
        # Get user resumes
        self.run_test("Get User Resumes", "GET", "resumes/", 200)
        
        # Create new resume
        success, response = self.run_test(
            "Create Resume",
            "POST",
            "resumes/",
            201,
            data={"title": "Test Resume", "sector": "Software Engineering"}
        )
        
        if success and response.get('resume', {}).get('resume_id'):
            self.resume_id = response['resume']['resume_id']
            self.log(f"✅ Resume created with ID: {self.resume_id}")
            
            # Update resume
            self.run_test(
                "Update Resume",
                "PUT",
                f"resumes/{self.resume_id}",
                200,
                data={
                    "full_name": "Test User",
                    "email": "test@example.com",
                    "summary": "Test professional summary",
                    "skills": [{"name": "Python", "level": "Expert"}]
                }
            )
            
            # Get specific resume
            self.run_test("Get Resume", "GET", f"resumes/{self.resume_id}", 200)
            
            # Export resume PDF
            self.run_test("Export Resume PDF", "GET", f"resumes/{self.resume_id}/pdf", 200)
        else:
            self.log("❌ Resume creation failed - skipping update tests")

    def test_ai_features(self):
        """Test AI-powered features"""
        if not self.token:
            self.log("❌ Skipping AI tests - no token available")
            return
            
        self.log("=== Testing AI Features ===")
        
        # Test AI chat
        self.run_test(
            "Rocket AI Chat",
            "POST",
            "ai/chat",
            200,
            data={"message": "Help me improve my resume"}
        )
        
        # Test AI suggestions (requires resume)
        if self.resume_id:
            self.run_test(
                "AI Resume Suggestions",
                "POST",
                "ai/suggestions",
                200,
                data={"resume_id": self.resume_id, "section": "general"}
            )

    def test_knowledge_base(self):
        """Test knowledge base endpoints"""
        self.log("=== Testing Knowledge Base ===")
        
        # Get articles
        self.run_test("Get Knowledge Articles", "GET", "knowledge/", 200)
        
        # Search articles
        self.run_test("Search Articles", "GET", "knowledge/?search=resume", 200)

    def test_admin_endpoints(self):
        """Test admin endpoints (requires admin token)"""
        if not self.token:
            self.log("❌ Skipping admin tests - no token available")
            return
            
        self.log("=== Testing Admin Endpoints ===")
        
        # Admin dashboard
        self.run_test("Admin Dashboard", "GET", "admin/dashboard", 200)
        
        # Get all users (OnBoard)
        self.run_test("Get All Users", "GET", "admin/users", 200)

    def test_super_admin_endpoints(self):
        """Test super admin endpoints"""
        # First login as super admin
        if not self.test_super_admin_login():
            self.log("❌ Skipping super admin tests - login failed")
            return
            
        self.log("=== Testing Super Admin Endpoints ===")
        
        # Super admin dashboard
        self.run_test("Super Admin Dashboard", "GET", "superadmin/dashboard", 200)
        
        # More data endpoint
        self.run_test("Super Admin More Data", "GET", "superadmin/more-data", 200)
        
        # Site intelligence
        self.run_test("Site Intelligence", "GET", "superadmin/intelligence", 200)
        
        # Filters
        self.run_test("Filters", "GET", "superadmin/filters", 200)
        
        # Restore quick login token
        if hasattr(self, 'quick_token'):
            self.token = self.quick_token

    def test_search_functionality(self):
        """Test global search"""
        self.log("=== Testing Search Functionality ===")
        
        # Global search
        self.run_test("Global Search", "GET", "search/?q=resume", 200)

    def test_payment_endpoints(self):
        """Test payment-related endpoints"""
        if not self.token:
            self.log("❌ Skipping payment tests - no token available")
            return
            
        self.log("=== Testing Payment Endpoints ===")
        
        # Note: We won't test actual checkout creation to avoid charges
        # Just test pricing endpoint which is already covered in public tests
        pass

    def run_all_tests(self):
        """Run all test suites"""
        self.log("🚀 Starting Rocket Resume API Test Suite")
        self.log(f"Testing against: {self.base_url}")
        
        # Test API availability
        success, _ = self.test_api_root()
        if not success:
            self.log("❌ API root endpoint failed - aborting tests")
            return self.generate_report()
        
        # Run test suites
        self.test_public_endpoints()
        
        # Login and test authenticated endpoints
        if self.test_quick_login():
            self.test_auth_endpoints()
            self.test_resume_operations()
            self.test_ai_features()
            self.test_search_functionality()
            self.test_payment_endpoints()
            self.test_admin_endpoints()
            self.test_super_admin_endpoints()
        
        self.test_knowledge_base()
        
        return self.generate_report()

    def generate_report(self):
        """Generate test report"""
        self.log("=" * 50)
        self.log("🎯 TEST SUMMARY")
        self.log("=" * 50)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        self.log(f"Tests Run: {self.tests_run}")
        self.log(f"Tests Passed: {self.tests_passed}")
        self.log(f"Tests Failed: {len(self.failed_tests)}")
        self.log(f"Success Rate: {success_rate:.1f}%")
        
        if self.failed_tests:
            self.log("\n❌ FAILED TESTS:")
            for test in self.failed_tests:
                if 'error' in test:
                    self.log(f"  - {test['test']}: {test['error']}")
                else:
                    self.log(f"  - {test['test']}: Expected {test['expected']}, got {test['actual']}")
        
        # Return results for test report
        return {
            "tests_run": self.tests_run,
            "tests_passed": self.tests_passed,
            "tests_failed": len(self.failed_tests),
            "success_rate": success_rate,
            "failed_tests": self.failed_tests
        }

def main():
    """Main test execution"""
    tester = RocketResumeAPITester()
    results = tester.run_all_tests()
    
    # Exit with appropriate code
    if results["tests_failed"] == 0:
        print("\n🎉 All tests passed!")
        sys.exit(0)
    else:
        print(f"\n⚠️  {results['tests_failed']} tests failed")
        sys.exit(1)

if __name__ == "__main__":
    main()