UPDATE courses
SET video_url = COALESCE(video_url, CASE
        WHEN slug = 'core-java' THEN 'https://www.youtube.com/watch?v=A74TOX803D0'
        WHEN slug = 'advanced-java' THEN 'https://www.youtube.com/watch?v=gvQGKRlgop4'
        WHEN slug = 'python-programming' THEN 'https://www.youtube.com/watch?v=eWRfhZUzrAc'
        WHEN slug = 'c-cpp-programming' THEN 'https://www.youtube.com/watch?v=vLnPwxZdW4Y'
        WHEN slug = 'data-structures-algorithms' THEN 'https://www.youtube.com/watch?v=8hly31xKli0'
        WHEN slug = 'html-css-javascript' THEN 'https://www.youtube.com/watch?v=zJSY8tbf_ys'
        WHEN slug = 'react-js' THEN 'https://www.youtube.com/watch?v=x4rFhThSX04'
        WHEN slug = 'java-full-stack-development' THEN 'https://www.youtube.com/watch?v=5PdEmeopJVQ'
        WHEN slug = 'spring-boot-rest-apis' THEN 'https://www.youtube.com/watch?v=31KTdfRH6nY'
        WHEN slug = 'flutter-app-development' THEN 'https://www.youtube.com/watch?v=VPvVD8t02U8'
        WHEN slug = 'sql-mysql' THEN 'https://www.youtube.com/watch?v=HXV3zeQKqGY'
        WHEN slug = 'advanced-excel' THEN 'https://www.youtube.com/watch?v=E2dRKo94VfM'
        WHEN slug = 'power-bi' THEN 'https://www.youtube.com/watch?v=KdC5R7oPCAI'
        WHEN slug = 'python-data-analytics' THEN 'https://www.youtube.com/watch?v=r-uOLxNrNk8'
        WHEN slug = 'cybersecurity-fundamentals' THEN 'https://www.youtube.com/watch?v=9HOpanT0GRs'
        WHEN slug = 'ethical-hacking-fundamentals' THEN 'https://www.youtube.com/watch?v=3Kq1MIfTWCE'
        WHEN slug = 'computer-networking' THEN 'https://www.youtube.com/watch?v=fQbBPa0ADvs'
        WHEN slug = 'aws-cloud-fundamentals' THEN 'https://www.youtube.com/watch?v=7HKot-brXFE'
        WHEN slug = 'git-github' THEN 'https://www.youtube.com/watch?v=mAFoROnOfHs'
        WHEN slug = 'ai-machine-learning' THEN 'https://www.youtube.com/watch?v=i_LwzRVP7bg'
        WHEN slug = 'generative-ai-fundamentals' THEN 'https://www.youtube.com/watch?v=k7HaeJs-N-o'
        ELSE NULL
    END),
    video_duration_minutes = COALESCE(video_duration_minutes, CASE
        WHEN slug = 'core-java' THEN 251
        WHEN slug = 'advanced-java' THEN 356
        WHEN slug = 'python-programming' THEN 280
        WHEN slug = 'c-cpp-programming' THEN 242
        WHEN slug = 'data-structures-algorithms' THEN 323
        WHEN slug = 'html-css-javascript' THEN 1275
        WHEN slug = 'react-js' THEN 941
        WHEN slug = 'java-full-stack-development' THEN 161
        WHEN slug = 'spring-boot-rest-apis' THEN 211
        WHEN slug = 'flutter-app-development' THEN 2200
        WHEN slug = 'sql-mysql' THEN 261
        WHEN slug = 'advanced-excel' THEN 215
        WHEN slug = 'power-bi' THEN 424
        WHEN slug = 'python-data-analytics' THEN 263
        WHEN slug = 'cybersecurity-fundamentals' THEN 465
        WHEN slug = 'ethical-hacking-fundamentals' THEN 892
        WHEN slug = 'computer-networking' THEN 739
        WHEN slug = 'aws-cloud-fundamentals' THEN 827
        WHEN slug = 'git-github' THEN 82
        WHEN slug = 'ai-machine-learning' THEN 234
        WHEN slug = 'generative-ai-fundamentals' THEN 261
        ELSE NULL
    END)
WHERE slug IN (
    'core-java', 'advanced-java', 'python-programming', 'c-cpp-programming',
    'data-structures-algorithms', 'html-css-javascript', 'react-js',
    'java-full-stack-development', 'spring-boot-rest-apis', 'flutter-app-development',
    'sql-mysql', 'advanced-excel', 'power-bi', 'python-data-analytics',
    'cybersecurity-fundamentals', 'ethical-hacking-fundamentals', 'computer-networking',
    'aws-cloud-fundamentals', 'git-github', 'ai-machine-learning', 'generative-ai-fundamentals'
)
AND (video_url IS NULL OR video_duration_minutes IS NULL);
