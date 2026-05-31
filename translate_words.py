import os
import re
import sys
import json
import time
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
import pypdf

# Path configuration
PDF_PATH = "American_Oxford_3000.pdf"
CACHE_PATH = "translation_cache.json"
OUTPUT_JSON_PATH = "words.json"

# Ensure output directory for cache exists
os.makedirs(os.path.dirname(os.path.abspath(CACHE_PATH)) or '.', exist_ok=True)

def load_cache():
    if os.path.exists(CACHE_PATH):
        try:
            with open(CACHE_PATH, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading cache: {e}. Starting fresh.")
    return {}

def save_cache(cache):
    try:
        with open(CACHE_PATH, 'w', encoding='utf-8') as f:
            json.dump(cache, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Error saving cache: {e}")

def translate_word(vocab):
    """
    Translates a single English word to Thai and extracts IPA pronunciation.
    Returns (meaning, pronunciation) or (None, None) on failure.
    """
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=th&dt=t&dt=rm&q={urllib.parse.quote(vocab)}"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'})
    
    retries = 3
    backoff = 2
    
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=5) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode('utf-8'))
                    
                    # Extract meaning
                    meaning = data[0][0][0]
                    meaning = meaning.strip()
                    
                    # Extract pronunciation (IPA)
                    pron = ''
                    if len(data[0]) > 1 and len(data[0][1]) > 3 and data[0][1][3] is not None:
                        pron = data[0][1][3].strip()
                    elif len(data[0]) > 1 and len(data[0][1]) > 2 and data[0][1][2] is not None:
                        pron = data[0][1][2].strip()
                    
                    if pron:
                        pron = f"/{pron}/"
                    else:
                        pron = "/-/"
                        
                    return meaning, pron
                elif response.status == 429:
                    print(f"Rate limited for '{vocab}'. Retrying in {backoff}s...")
                    time.sleep(backoff)
                    backoff *= 2
                else:
                    print(f"HTTP {response.status} for '{vocab}'. Retrying...")
                    time.sleep(backoff)
                    backoff *= 2
        except Exception as e:
            print(f"Error translating '{vocab}' (Attempt {attempt+1}/{retries}): {e}")
            time.sleep(backoff)
            backoff *= 2
            
    return None, None

def main():
    sys.stdout.reconfigure(encoding='utf-8')
    print("🚀 Starting PDF Vocabulary Extraction and Translation Pipeline...")
    
    # 1. Load PDF
    if not os.path.exists(PDF_PATH):
        print(f"Error: PDF file not found at {PDF_PATH}")
        sys.exit(1)
        
    reader = pypdf.PdfReader(PDF_PATH)
    print(f"Loaded {len(reader.pages)} pages from PDF.")
    
    # 2. Extract and merge text lines
    text_content = '\n'.join([page.extract_text() for page in reader.pages])
    raw_lines = text_content.split('\n')
    
    merged_lines = []
    skip_next = False
    for idx, line in enumerate(raw_lines):
        if skip_next:
            skip_next = False
            continue
        line = line.strip()
        if line.endswith(',') and idx + 1 < len(raw_lines):
            line = line + ' ' + raw_lines[idx+1].strip()
            skip_next = True
        merged_lines.append(line)
        
    # 3. Parse Vocabulary and Parts of Speech
    # List of recognized POS representations in PDF
    POS_PATTERN = r'(v\.|n\.|adj\.|adv\.|prep\.|conj\.|pron\.|det\.|exclam\.|number|indefinite article|definite article|noun\.|adj\./adv\.)'
    word_regex = re.compile(r'^([a-zA-Z\s\-\d\(\)\,\/’\x27\:\!]+?)\s+' + POS_PATTERN)
    
    clean_words = []
    seen_vocabs = set()
    
    for line in merged_lines:
        line = line.strip()
        # Skip headers, footers, titles, empty lines
        if not line or 'Oxford University Press' in line or 'The Oxford 3000' in line or line.isdigit() or re.match(r'^\d+\s*/\s*\d+$', line):
            continue
            
        m = word_regex.search(line)
        if m:
            vocab = m.group(1).strip()
            # Clean trailing commas or slashes from vocab
            vocab = re.sub(r'[\,\s\/]+$', '', vocab).strip()
            
            # Skip if empty or too short
            if not vocab or len(vocab) < 1:
                continue
                
            # Avoid duplicate entries for the exact same spelling
            if vocab in seen_vocabs:
                continue
                
            seen_vocabs.add(vocab)
            
            # Find CEFR levels (A1, A2, B1, B2)
            cefrs = re.findall(r'\b([AB][12])\b', line)
            cefr = cefrs[0] if cefrs else 'A1'
            
            # Find all POS
            pos_list = re.findall(POS_PATTERN, line)
            # Normalize noun. to n.
            pos_list = ['n.' if p == 'noun.' else p for p in pos_list]
            pos = ', '.join(sorted(list(set(pos_list))))
            
            clean_words.append({
                "vocab": vocab,
                "pos": pos,
                "cefr": cefr
            })
            
    print(f"Found {len(clean_words)} unique vocabulary items to process.")
    
    # 4. Load cache
    cache = load_cache()
    print(f"Loaded cache containing {len(cache)} translated words.")
    
    # Filter words that need translation
    words_to_translate = [w for w in clean_words if w['vocab'] not in cache]
    print(f"{len(words_to_translate)} words need translation.")
    
    # 5. Perform translations
    if words_to_translate:
        print("Translating words using ThreadPoolExecutor...")
        batch_size = 50
        
        # Run in small chunks to periodically save cache
        for i in range(0, len(words_to_translate), batch_size):
            chunk = words_to_translate[i:i+batch_size]
            print(f"Processing chunk {i//batch_size + 1}/{-(-len(words_to_translate)//batch_size)} (Words {i} to {i+len(chunk)})...")
            
            with ThreadPoolExecutor(max_workers=5) as executor:
                future_to_word = {executor.submit(translate_word, w['vocab']): w['vocab'] for w in chunk}
                
                for future in as_completed(future_to_word):
                    word = future_to_word[future]
                    try:
                        meaning, pron = future.result()
                        if meaning:
                            cache[word] = {
                                "meaning": meaning,
                                "pron": pron
                            }
                        else:
                            print(f"⚠️ Failed to translate: {word}")
                    except Exception as exc:
                        print(f"⚠️ Thread error for {word}: {exc}")
                        
            # Save cache after each chunk
            save_cache(cache)
            time.sleep(1.5)
            
    # 6. Compile final json list
    final_list = []
    for w in clean_words:
        vocab = w['vocab']
        if vocab in cache:
            final_list.append({
                "vocab": vocab,
                "pos": w['pos'],
                "cefr": w['cefr'],
                "meaning": cache[vocab]['meaning'],
                "pron": cache[vocab]['pron']
            })
            
    with open(OUTPUT_JSON_PATH, 'w', encoding='utf-8') as f:
        json.dump(final_list, f, ensure_ascii=False, indent=2)
        
    print(f"🎉 Success! Generated {len(final_list)} translated words in {OUTPUT_JSON_PATH}")

if __name__ == "__main__":
    main()
