UPDATE courses
SET syllabus = CONCAT(
    'Learning outcomes: ', description,
    '\n\nModule 1 - Foundations: build the vocabulary and core concepts needed to work with this subject.',
    '\n\nModule 2 - Guided Practice: apply the concepts in a practical workflow, review the result, and identify next steps.'
)
WHERE syllabus LIKE 'Sample syllabus for %'
  AND slug IN (
      'core-java', 'advanced-java', 'python-programming', 'c-cpp-programming',
      'data-structures-algorithms', 'html-css-javascript', 'react-js',
      'java-full-stack-development', 'spring-boot-rest-apis', 'flutter-app-development',
      'sql-mysql', 'advanced-excel', 'power-bi', 'python-data-analytics',
      'cybersecurity-fundamentals', 'ethical-hacking-fundamentals', 'computer-networking',
      'aws-cloud-fundamentals', 'git-github', 'ai-machine-learning', 'generative-ai-fundamentals'
  );

UPDATE course_modules
SET description = (
    SELECT CASE
        WHEN course_modules.sequence_number = 1
            THEN CONCAT('Establish the core concepts and vocabulary for ', course.title, '. ', course.description)
        ELSE CONCAT('Apply the foundations of ', course.title, ' in guided practice. ', course.description)
    END
    FROM courses course
    WHERE course.id = course_modules.course_id
)
WHERE description IN (
        'Core vocabulary, learning objectives, and foundational concepts.',
        'A starter outline for applied exercises, review, and next steps.'
    )
  AND EXISTS (
      SELECT 1
      FROM courses course
      WHERE course.id = course_modules.course_id
        AND course.slug IN (
            'core-java', 'advanced-java', 'python-programming', 'c-cpp-programming',
            'data-structures-algorithms', 'html-css-javascript', 'react-js',
            'java-full-stack-development', 'spring-boot-rest-apis', 'flutter-app-development',
            'sql-mysql', 'advanced-excel', 'power-bi', 'python-data-analytics',
            'cybersecurity-fundamentals', 'ethical-hacking-fundamentals', 'computer-networking',
            'aws-cloud-fundamentals', 'git-github', 'ai-machine-learning', 'generative-ai-fundamentals'
        )
  );

UPDATE lessons
SET title = (
        SELECT CONCAT(
            course.title,
            ' - ',
            CASE module.sequence_number
                WHEN 1 THEN 'Foundations'
                ELSE 'Guided Practice'
            END,
            ': ',
            CASE lessons.sequence_number
                WHEN 1 THEN 'Core concepts'
                ELSE 'Practice and review'
            END
        )
        FROM course_modules module
        JOIN courses course ON course.id = module.course_id
        WHERE module.id = lessons.module_id
    ),
    description = (
        SELECT CASE
            WHEN module.sequence_number = 1 AND lessons.sequence_number = 1
                THEN CONCAT('Learn the essential concepts, vocabulary, and learning goals for ', course.title, '.')
            WHEN module.sequence_number = 1
                THEN CONCAT('Practice the foundational ideas from ', course.title, ' with focused exercises and self-checks.')
            WHEN lessons.sequence_number = 1
                THEN CONCAT('Apply the concepts from ', course.title, ' in a guided, end-to-end workflow.')
            ELSE CONCAT('Review the ', course.title, ' workflow, check your understanding, and identify next steps.')
        END
        FROM course_modules module
        JOIN courses course ON course.id = module.course_id
        WHERE module.id = lessons.module_id
    ),
    content = (
        SELECT CONCAT(
            'Course focus: ',
            course.description,
            '\n\n',
            CASE
                WHEN module.sequence_number = 1 AND lessons.sequence_number = 1
                    THEN 'Key learning points: identify the core ideas, explain when they are useful, and connect them to a practical outcome. As you read, write down unfamiliar terms and summarize each idea in your own words.'
                WHEN module.sequence_number = 1
                    THEN 'Practice: choose a small example related to this subject, work through it step by step, and explain why each decision is appropriate. Check your result against the stated learning goals and correct any gaps.'
                WHEN lessons.sequence_number = 1
                    THEN 'Guided application: start with a clear goal, break the work into manageable steps, apply the foundational concepts, and inspect the result. Record assumptions and verify the outcome before moving on.'
                ELSE 'Review: explain the main concepts without notes, revisit any step that was difficult, and complete one independent example. You are ready to continue when you can justify your approach and verify the result.'
            END
        )
        FROM course_modules module
        JOIN courses course ON course.id = module.course_id
        WHERE module.id = lessons.module_id
    )
WHERE content LIKE 'Starter lesson outline for %'
  AND EXISTS (
      SELECT 1
      FROM course_modules module
      JOIN courses course ON course.id = module.course_id
      WHERE module.id = lessons.module_id
        AND course.slug IN (
            'core-java',
            'advanced-java',
            'python-programming',
            'c-cpp-programming',
            'data-structures-algorithms',
            'html-css-javascript',
            'react-js',
            'java-full-stack-development',
            'spring-boot-rest-apis',
            'flutter-app-development',
            'sql-mysql',
            'advanced-excel',
            'power-bi',
            'python-data-analytics',
            'cybersecurity-fundamentals',
            'ethical-hacking-fundamentals',
            'computer-networking',
            'aws-cloud-fundamentals',
            'git-github',
            'ai-machine-learning',
            'generative-ai-fundamentals'
        )
  );
