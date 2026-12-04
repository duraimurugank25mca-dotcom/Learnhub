"""Predefined sample Aptitude & Technical tests for Super Admin one-click setup."""

from typing import TypedDict


class SampleOption(TypedDict):
    option_label: str
    option_text: str
    is_correct: bool


class SampleQuestion(TypedDict):
    question_text: str
    code_snippet: str | None
    question_type: str
    marks: int
    explanation: str
    options: list[SampleOption]


class SampleTestPreset(TypedDict):
    key: str
    title: str
    description: str
    category: str
    subcategory: str
    duration_minutes: int
    passing_marks: int
    instructions: str
    questions: list[SampleQuestion]


def _opt(label: str, text: str, correct: bool = False) -> SampleOption:
    return {"option_label": label, "option_text": text, "is_correct": correct}


def _q(
    text: str,
    options: list[SampleOption],
    explanation: str,
    *,
    code: str | None = None,
    qtype: str = "mcq",
    marks: int = 1,
) -> SampleQuestion:
    return {
        "question_text": text,
        "code_snippet": code,
        "question_type": qtype,
        "marks": marks,
        "explanation": explanation,
        "options": options,
    }


SAMPLE_TEST_PRESETS: list[SampleTestPreset] = [
    {
        "key": "aptitude_quant_core",
        "title": "Quantitative Aptitude: Percentages, Profit & Loss & Speed",
        "description": "Placement-ready quantitative aptitude test covering Percentages, Profit & Loss, Time & Work, Speed & Distance, and Simple Interest.",
        "category": "APTITUDE",
        "subcategory": "Percentages, Profit & Loss, Speed & Time",
        "duration_minutes": 20,
        "passing_marks": 3,
        "instructions": "Read each quantitative problem carefully. Select the best option. You can mark questions for review before final submission.",
        "questions": [
            _q(
                "A student scores 450 out of 600 marks. What is the percentage scored?",
                [_opt("A", "70%"), _opt("B", "75%", True), _opt("C", "80%"), _opt("D", "85%")],
                "Percentage = (450 / 600) * 100 = 75%.",
            ),
            _q(
                "A laptop is bought for Rs. 40,000 and sold for Rs. 46,000. What is the profit percentage?",
                [_opt("A", "12%"), _opt("B", "14%"), _opt("C", "15%", True), _opt("D", "18%")],
                "Profit = 6,000. Profit % = (6000 / 40000) * 100 = 15%.",
            ),
            _q(
                "If 12 workers can complete a task in 10 days, how many days will 15 workers take?",
                [_opt("A", "6 days"), _opt("B", "8 days", True), _opt("C", "9 days"), _opt("D", "10 days")],
                "Work = 12 * 10 = 120 worker-days. Days for 15 workers = 120 / 15 = 8 days.",
            ),
            _q(
                "A train 150 m long passes a pole in 15 seconds. What is the speed of the train in km/hr?",
                [_opt("A", "36 km/hr", True), _opt("B", "40 km/hr"), _opt("C", "45 km/hr"), _opt("D", "54 km/hr")],
                "Speed = 150 / 15 = 10 m/s = 10 * (18 / 5) = 36 km/hr.",
            ),
            _q(
                "Find the simple interest on Rs. 4,000 at 5% per annum for 3 years.",
                [_opt("A", "Rs. 500"), _opt("B", "Rs. 600", True), _opt("C", "Rs. 650"), _opt("D", "Rs. 720")],
                "SI = (P * R * T) / 100 = (4000 * 5 * 3) / 100 = Rs. 600.",
            ),
        ],
    },
    {
        "key": "aptitude_ratios_prob",
        "title": "Quantitative Aptitude: Ratios, Averages & Probability",
        "description": "Practice placement aptitude questions on Ratios & Proportions, Averages, Permutations, and Probability.",
        "category": "APTITUDE",
        "subcategory": "Ratios, Averages & Probability",
        "duration_minutes": 20,
        "passing_marks": 3,
        "instructions": "Solve each problem without external calculators. You can switch between questions using the palette.",
        "questions": [
            _q(
                "The ratio of boys to girls in a class is 3:2. If there are 30 boys, how many total students are in the class?",
                [_opt("A", "45"), _opt("B", "50", True), _opt("C", "55"), _opt("D", "60")],
                "3 parts = 30 => 1 part = 10. Total parts = 3 + 2 = 5 => 50 students.",
            ),
            _q(
                "The average of 5 consecutive even numbers is 24. What is the largest of these numbers?",
                [_opt("A", "26"), _opt("B", "28", True), _opt("C", "30"), _opt("D", "32")],
                "The middle (3rd) number is 24, so the five even numbers are 20, 22, 24, 26, 28.",
            ),
            _q(
                "Two fair dice are thrown simultaneously. What is the probability of getting a sum of 7?",
                [_opt("A", "1/12"), _opt("B", "1/9"), _opt("C", "1/6", True), _opt("D", "1/4")],
                "Favorable pairs: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) = 6 out of 36 outcomes = 1/6.",
            ),
            _q(
                "If A:B = 2:3 and B:C = 4:5, what is A:C?",
                [_opt("A", "6:15"), _opt("B", "8:15", True), _opt("C", "2:5"), _opt("D", "4:9")],
                "A:B = 8:12 and B:C = 12:15, so A:C = 8:15.",
            ),
            _q(
                "In how many ways can the letters of the word 'CODE' be arranged?",
                [_opt("A", "12"), _opt("B", "16"), _opt("C", "24", True), _opt("D", "36")],
                "4 distinct letters can be arranged in 4! = 24 ways.",
            ),
        ],
    },
    {
        "key": "aptitude_logical_reasoning",
        "title": "Logical Reasoning: Series, Coding & Blood Relations",
        "description": "Assess analytical reasoning skills across Number Series, Coding-Decoding, Blood Relations, and Direction Sense.",
        "category": "LOGICAL REASONING",
        "subcategory": "Number Series, Coding & Blood Relations",
        "duration_minutes": 15,
        "passing_marks": 2,
        "instructions": "Analyze patterns carefully before choosing an option.",
        "questions": [
            _q(
                "Find the next number in the series: 3, 7, 15, 31, 63, ?",
                [_opt("A", "125"), _opt("B", "127", True), _opt("C", "129"), _opt("D", "131")],
                "Each term follows (prev * 2) + 1: 63 * 2 + 1 = 127.",
            ),
            _q(
                "If CODE is written as DPEF, how is LEARN written in that code?",
                [_opt("A", "MFBSO", True), _opt("B", "MFBRO"), _opt("C", "NFBSO"), _opt("D", "MEBSO")],
                "Each letter is shifted forward by +1: L->M, E->F, A->B, R->S, N->O.",
            ),
            _q(
                "Pointing to a photograph, Ravi said, 'She is the daughter of my grandfather's only son.' How is the girl related to Ravi?",
                [_opt("A", "Cousin"), _opt("B", "Mother"), _opt("C", "Sister", True), _opt("D", "Aunt")],
                "Grandfather's only son is Ravi's father. His daughter is Ravi's sister.",
            ),
            _q(
                "A person walks 5 km North, then turns right and walks 3 km, then turns right and walks 5 km. How far is he from the starting point?",
                [_opt("A", "3 km", True), _opt("B", "5 km"), _opt("C", "8 km"), _opt("D", "13 km")],
                "Walking 5 km North, 3 km East, and 5 km South leaves him 3 km East of start.",
            ),
        ],
    },
    {
        "key": "aptitude_verbal_ability",
        "title": "Verbal Ability: Grammar, Vocabulary & Sentence Correction",
        "description": "Evaluate English proficiency for campus interviews and written rounds.",
        "category": "VERBAL ABILITY",
        "subcategory": "Grammar & Sentence Correction",
        "duration_minutes": 10,
        "passing_marks": 2,
        "instructions": "Choose the most grammatically accurate and contextually appropriate option.",
        "questions": [
            _q(
                "Choose the grammatically correct sentence:",
                [
                    _opt("A", "Neither the manager nor the clerk were present."),
                    _opt("B", "Neither the manager nor the clerk was present.", True),
                    _opt("C", "Neither the manager or the clerk was present."),
                    _opt("D", "Neither the manager nor the clerk are present."),
                ],
                "'Neither ... nor' takes a singular verb when both subjects are singular ('was').",
            ),
            _q(
                "Select the closest synonym for 'PRAGMATIC':",
                [_opt("A", "Idealistic"), _opt("B", "Practical", True), _opt("C", "Vague"), _opt("D", "Stubborn")],
                "Pragmatic means dealing with things sensibly and realistically (practical).",
            ),
            _q(
                "Fill in the blank: She has been working on this project _____ Monday.",
                [_opt("A", "for"), _opt("B", "from"), _opt("C", "since", True), _opt("D", "during")],
                "'Since' is used with a specific starting point in time.",
            ),
        ],
    },
    {
        "key": "technical_cs_fundamentals",
        "title": "Technical Fundamentals: Python, SQL, OS & DBMS",
        "description": "Core CS technical assessment covering Python, SQL, DBMS, Operating Systems, and HTTP/Networking.",
        "category": "TECHNICAL",
        "subcategory": "Python, SQL, DBMS & OS",
        "duration_minutes": 20,
        "passing_marks": 3,
        "instructions": "Answer all technical multiple-choice questions carefully.",
        "questions": [
            _q(
                "Which SQL clause is used to filter groups created by GROUP BY?",
                [_opt("A", "WHERE"), _opt("B", "HAVING", True), _opt("C", "ORDER BY"), _opt("D", "DISTINCT")],
                "WHERE filters rows before grouping; HAVING filters groups after aggregation.",
            ),
            _q(
                "Which HTTP status code indicates that a resource was successfully created?",
                [_opt("A", "200"), _opt("B", "201", True), _opt("C", "204"), _opt("D", "409")],
                "201 Created indicates a request succeeded and led to creation of a resource.",
            ),
            _q(
                "In Operating Systems, which scheduling algorithm can cause starvation for long processes?",
                [
                    _opt("A", "Round Robin"),
                    _opt("B", "First Come First Served"),
                    _opt("C", "Shortest Job First", True),
                    _opt("D", "FIFO"),
                ],
                "Shortest Job First (SJF) continuously prioritizes short jobs, potentially starving long processes.",
            ),
            _q(
                "What does ACID stand for in Database Management Systems?",
                [
                    _opt("A", "Atomicity, Consistency, Isolation, Durability", True),
                    _opt("B", "Accuracy, Concurrency, Integrity, Durability"),
                    _opt("C", "Atomicity, Concurrency, Isolation, Dependency"),
                    _opt("D", "Availability, Consistency, Isolation, Durability"),
                ],
                "ACID stands for Atomicity, Consistency, Isolation, Durability.",
            ),
            _q(
                "Which data structure uses LIFO (Last In, First Out) ordering?",
                [_opt("A", "Queue"), _opt("B", "Stack", True), _opt("C", "Linked List"), _opt("D", "Binary Heap")],
                "A Stack pushes and pops elements from the top, following Last In, First Out (LIFO).",
            ),
        ],
    },
    {
        "key": "technical_dsa_networks",
        "title": "Technical Assessment: Data Structures, Algorithms & Networks",
        "description": "Placement technical round covering Time Complexity, Trees, Graphs, TCP/IP, and OOP concepts.",
        "category": "TECHNICAL",
        "subcategory": "DSA, OOP & Computer Networks",
        "duration_minutes": 25,
        "passing_marks": 3,
        "instructions": "Evaluate time complexity, protocol behavior, and data structure properties.",
        "questions": [
            _q(
                "What is the worst-case time complexity of Binary Search on a sorted array of size n?",
                [_opt("A", "O(1)"), _opt("B", "O(log n)", True), _opt("C", "O(n)"), _opt("D", "O(n log n)")],
                "Binary search halves the search space at each step, giving O(log n) worst-case complexity.",
            ),
            _q(
                "Which traversal of a Binary Search Tree (BST) yields elements in sorted ascending order?",
                [_opt("A", "Preorder"), _opt("B", "Inorder", True), _opt("C", "Postorder"), _opt("D", "Level-order")],
                "Inorder traversal (Left, Root, Right) visits BST nodes in non-decreasing sorted order.",
            ),
            _q(
                "Which transport layer protocol is connection-oriented and guarantees reliable delivery?",
                [_opt("A", "UDP"), _opt("B", "ICMP"), _opt("C", "TCP", True), _opt("D", "ARP")],
                "TCP establishes a connection via 3-way handshake and provides reliable, ordered delivery.",
            ),
            _q(
                "Which OOP concept allows a subclass to provide a specific implementation of a method already defined in its parent class?",
                [_opt("A", "Encapsulation"), _opt("B", "Method Overriding", True), _opt("C", "Abstraction"), _opt("D", "Composition")],
                "Method overriding lets a subclass redefine a parent class method at runtime (polymorphism).",
            ),
            _q(
                "Which algorithm is used to find the shortest path in an unweighted graph?",
                [_opt("A", "Depth-First Search (DFS)"), _opt("B", "Breadth-First Search (BFS)", True), _opt("C", "Kruskal's Algorithm"), _opt("D", "Prim's Algorithm")],
                "BFS explores vertices level by level, guaranteeing the shortest path in unweighted graphs.",
            ),
        ],
    },
    {
        "key": "technical_programming_output",
        "title": "Programming & Output Prediction: Python & JavaScript",
        "description": "Technical coding logic and output prediction questions for Python and JavaScript campus interviews.",
        "category": "PROGRAMMING",
        "subcategory": "Python & JavaScript Output Prediction",
        "duration_minutes": 20,
        "passing_marks": 2,
        "instructions": "Trace the code snippets carefully and select the exact output.",
        "questions": [
            _q(
                "What is the output of the following Python snippet?",
                [_opt("A", "[1, 4, 9, 16]"), _opt("B", "[4, 16]", True), _opt("C", "[2, 4]"), _opt("D", "[1, 9]")],
                "Only even numbers (2 and 4) pass `x % 2 == 0`, producing [4, 16].",
                code="nums = [1, 2, 3, 4]\nres = [x * x for x in nums if x % 2 == 0]\nprint(res)",
                qtype="output_prediction",
                marks=2,
            ),
            _q(
                "What will be printed by this JavaScript code?",
                [_opt("A", "[2, 3, 4]"), _opt("B", "[3, 4]", True), _opt("C", "[2, 3]"), _opt("D", "[4]")],
                "map produces [2, 3, 4]; filter(> 2) keeps [3, 4].",
                code="const a = [1, 2, 3];\nconst b = a.map(x => x + 1).filter(x => x > 2);\nconsole.log(b);",
                qtype="output_prediction",
                marks=2,
            ),
            _q(
                "What is the time complexity of looking up a key in a Python dict on average?",
                [_opt("A", "O(1)", True), _opt("B", "O(log n)"), _opt("C", "O(n)"), _opt("D", "O(n log n)")],
                "Python dictionaries use open-addressing hash tables with O(1) average lookup.",
                qtype="coding_mcq",
                marks=2,
            ),
        ],
    },
]
