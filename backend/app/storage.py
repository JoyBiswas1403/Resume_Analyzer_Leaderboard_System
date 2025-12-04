import boto3
import os
import shutil
from botocore.exceptions import NoCredentialsError

MINIO_URL = os.getenv("MINIO_URL", "http://minio:9000")
ACCESS_KEY = os.getenv("MINIO_ROOT_USER", "minioadmin")
SECRET_KEY = os.getenv("MINIO_ROOT_PASSWORD", "minioadmin")
BUCKET_NAME = "resumes"
USE_LOCAL_STORAGE = os.getenv("USE_LOCAL_STORAGE", "false").lower() == "true"
LOCAL_STORAGE_DIR = "data/uploads"

if not USE_LOCAL_STORAGE:
    try:
        s3 = boto3.client('s3',
                          endpoint_url=MINIO_URL,
                          aws_access_key_id=ACCESS_KEY,
                          aws_secret_access_key=SECRET_KEY)
    except:
        print("MinIO connection failed, falling back to local storage")
        USE_LOCAL_STORAGE = True

def init_bucket():
    if USE_LOCAL_STORAGE:
        os.makedirs(LOCAL_STORAGE_DIR, exist_ok=True)
        return

    try:
        s3.create_bucket(Bucket=BUCKET_NAME)
    except:
        pass # Bucket likely exists

def upload_file_to_s3(file_obj, object_name):
    if USE_LOCAL_STORAGE:
        try:
            file_path = os.path.join(LOCAL_STORAGE_DIR, object_name)
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file_obj, buffer)
            return True
        except Exception as e:
            print(f"Local upload failed: {e}")
            return False

    try:
        s3.upload_fileobj(file_obj, BUCKET_NAME, object_name)
        return True
    except NoCredentialsError:
        print("Credentials not available")
        return False
