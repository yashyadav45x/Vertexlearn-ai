INSERT INTO categories (name, slug, description, active) VALUES
    ('Programming & Software Development', 'programming-software-development', 'Programming languages, software engineering, and core computer science skills.', TRUE),
    ('Web & App Development', 'web-app-development', 'Modern web application and mobile application development.', TRUE),
    ('Database & Data Analytics', 'database-data-analytics', 'Relational data, spreadsheets, and practical analytics tools.', TRUE),
    ('Cybersecurity & Networking', 'cybersecurity-networking', 'Security foundations, ethical practice, and computer networking.', TRUE),
    ('Cloud & DevOps', 'cloud-devops', 'Cloud platform fundamentals and collaborative software delivery.', TRUE),
    ('Artificial Intelligence', 'artificial-intelligence', 'Machine learning and generative AI fundamentals.', TRUE);

INSERT INTO courses (
    title, slug, description, syllabus, category_id, instructor_name, course_level,
    duration_minutes, thumbnail_url, price, currency_code, published
)
SELECT
    seed.title,
    seed.slug,
    seed.description,
    CONCAT(
        'Sample syllabus for ', seed.title,
        '. Module 1: foundations and core concepts. Module 2: guided practice and applied review. ',
        'Replace this starter outline with instructor-approved lesson content before production use.'
    ),
    categories.id,
    'VertexLearn Faculty',
    seed.course_level,
    seed.duration_minutes,
    '/assets/course-placeholder.svg',
    seed.price,
    'INR',
    TRUE
FROM (
    SELECT 'Core Java' AS title, 'core-java' AS slug, 'Learn Java syntax, object-oriented programming, collections, and the foundations needed to build reliable applications.' AS description, 'Beginner' AS course_level, 600 AS duration_minutes, 499.00 AS price, 'programming-software-development' AS category_slug
    UNION ALL SELECT 'Advanced Java', 'advanced-java', 'Build on Java fundamentals with concurrency, streams, JVM concepts, and production application patterns.', 'Advanced', 900, 899.00, 'programming-software-development'
    UNION ALL SELECT 'Python Programming', 'python-programming', 'Start writing Python programs and practice core language features, modules, and reusable code.', 'Beginner', 720, 599.00, 'programming-software-development'
    UNION ALL SELECT 'C & C++ Programming', 'c-cpp-programming', 'Study structured programming, memory concepts, and object-oriented techniques with C and C++.', 'Intermediate', 900, 799.00, 'programming-software-development'
    UNION ALL SELECT 'Data Structures & Algorithms', 'data-structures-algorithms', 'Practice common data structures, algorithm design, complexity analysis, and problem-solving strategies.', 'Intermediate', 960, 999.00, 'programming-software-development'
    UNION ALL SELECT 'HTML, CSS & JavaScript', 'html-css-javascript', 'Create interactive web pages using semantic HTML, responsive CSS, and JavaScript fundamentals.', 'Beginner', 720, 599.00, 'web-app-development'
    UNION ALL SELECT 'React.js', 'react-js', 'Build component-based interfaces and learn state, props, effects, and modern React application structure.', 'Intermediate', 720, 799.00, 'web-app-development'
    UNION ALL SELECT 'Java Full Stack Development', 'java-full-stack-development', 'Connect Java backend services with web frontends and learn the full-stack application workflow.', 'Intermediate', 1200, 1499.00, 'web-app-development'
    UNION ALL SELECT 'Spring Boot & REST APIs', 'spring-boot-rest-apis', 'Design REST endpoints and build maintainable backend services with Spring Boot.', 'Intermediate', 840, 999.00, 'web-app-development'
    UNION ALL SELECT 'Flutter App Development', 'flutter-app-development', 'Build cross-platform mobile interfaces with Flutter widgets, layouts, and application state.', 'Beginner', 840, 899.00, 'web-app-development'
    UNION ALL SELECT 'SQL & MySQL', 'sql-mysql', 'Query relational data and learn schema design, joins, constraints, and practical MySQL usage.', 'Beginner', 600, 499.00, 'database-data-analytics'
    UNION ALL SELECT 'Advanced Excel', 'advanced-excel', 'Use formulas, data tools, pivot tables, and automation techniques for deeper spreadsheet analysis.', 'Intermediate', 540, 499.00, 'database-data-analytics'
    UNION ALL SELECT 'Power BI', 'power-bi', 'Transform datasets into interactive reports and dashboards using core Power BI workflows.', 'Intermediate', 660, 699.00, 'database-data-analytics'
    UNION ALL SELECT 'Python for Data Analytics', 'python-data-analytics', 'Analyze and summarize datasets with Python workflows, data manipulation, and visual exploration.', 'Intermediate', 780, 799.00, 'database-data-analytics'
    UNION ALL SELECT 'Cybersecurity Fundamentals', 'cybersecurity-fundamentals', 'Understand security principles, common threats, risk reduction, and responsible defensive practices.', 'Beginner', 600, 599.00, 'cybersecurity-networking'
    UNION ALL SELECT 'Ethical Hacking Fundamentals', 'ethical-hacking-fundamentals', 'Learn authorized security assessment concepts, scope, reporting, and safe lab-based methodology.', 'Intermediate', 720, 799.00, 'cybersecurity-networking'
    UNION ALL SELECT 'Computer Networking', 'computer-networking', 'Explore network layers, addressing, routing, protocols, and practical troubleshooting foundations.', 'Beginner', 600, 599.00, 'cybersecurity-networking'
    UNION ALL SELECT 'AWS Cloud Fundamentals', 'aws-cloud-fundamentals', 'Learn core cloud concepts and introductory AWS services, identity, storage, and compute.', 'Beginner', 600, 699.00, 'cloud-devops'
    UNION ALL SELECT 'Git & GitHub', 'git-github', 'Manage source history, branches, collaboration, and code review workflows with Git and GitHub.', 'Beginner', 360, 299.00, 'cloud-devops'
    UNION ALL SELECT 'AI & Machine Learning', 'ai-machine-learning', 'Explore machine-learning concepts, model workflows, evaluation, and responsible AI fundamentals.', 'Intermediate', 900, 999.00, 'artificial-intelligence'
    UNION ALL SELECT 'Generative AI Fundamentals', 'generative-ai-fundamentals', 'Understand generative AI concepts, practical use cases, limitations, and responsible use.', 'Beginner', 480, 599.00, 'artificial-intelligence'
) seed
JOIN categories ON categories.slug = seed.category_slug
WHERE NOT EXISTS (
    SELECT 1 FROM courses existing WHERE existing.slug = seed.slug
);

INSERT INTO course_modules (course_id, title, description, sequence_number)
SELECT
    courses.id,
    CONCAT(courses.title, ' - ', module_seed.module_name),
    module_seed.description,
    module_seed.sequence_number
FROM courses
CROSS JOIN (
    SELECT 1 AS sequence_number, 'Foundations' AS module_name, 'Core vocabulary, learning objectives, and foundational concepts.' AS description
    UNION ALL
    SELECT 2, 'Guided Practice', 'A starter outline for applied exercises, review, and next steps.'
) module_seed
WHERE NOT EXISTS (
    SELECT 1
    FROM course_modules existing
    WHERE existing.course_id = courses.id
      AND existing.sequence_number = module_seed.sequence_number
);

INSERT INTO lessons (
    module_id, title, description, content, duration_minutes, sequence_number
)
SELECT
    course_modules.id,
    CONCAT(course_modules.title, ' - ', lesson_seed.lesson_name),
    lesson_seed.description,
    CONCAT(
        'Starter lesson outline for ', course_modules.title, '. ',
        'This sample content must be replaced with instructor-authored material before production delivery.'
    ),
    lesson_seed.duration_minutes,
    lesson_seed.sequence_number
FROM course_modules
CROSS JOIN (
    SELECT 1 AS sequence_number, 'Concepts' AS lesson_name, 'An introductory lesson outline for key ideas and terminology.' AS description, 20 AS duration_minutes
    UNION ALL
    SELECT 2, 'Review and Practice', 'A starter exercise outline to reinforce the module concepts.', 25
) lesson_seed
WHERE NOT EXISTS (
    SELECT 1
    FROM lessons existing
    WHERE existing.module_id = course_modules.id
      AND existing.sequence_number = lesson_seed.sequence_number
);
