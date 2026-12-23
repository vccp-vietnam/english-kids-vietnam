import re, sys
src = open('tools/tmp/expert.py').read()
FORCE = {'chick': ['ʧˈɪk', 'ʧɪk', 'ʧˈᵻk', 'ʧˈɪɪk'], 'wall': ['wˈɔl', 'wˈɔːl', 'wˈɑl', 'wˈɔᵊl'], 'hundredths': ['hˈʌndɹədθs', 'hˈʌndɹətθs', 'hˈʌndɹəθs', 'hˈʌndɹɪdθ s'], 'the': ['ðˈʌ', 'ðə', 'ðˈə', 'ðʌ']}
src = src.replace("T = sorted(T.items())[i::n]", "T = [x for x in sorted(T.items()) if x[0][0] in FORCE][i::n]")
src = src.replace("read_word(pipe, txt + '.', v,", "read_after(pipe, f'[{name}](/{FORCE[name][fi]}/).', v,").replace("            for d in ((0, .12, .24) if v == main else (0, .15)):", "            for fi in range(4):\n              for d in ((0, .12) if v == main else (0,)):")
src = src.replace("f'{L} {min(1.1, sp + d):.2f} {v}'", "f'{FORCE[name][fi]} {L} {min(1.1, sp + d):.2f} {v}'").replace("LEAD_INS + ['One more time...', 'Repeat after me:', 'My favorite word is...']", "['One more time...', 'Repeat after me:', 'Here it is:', 'Say this word:', 'Now listen...']").replace('expert-{i}', 'expert2-{i}').replace("mp3\"; W.write(c[2]", "b.mp3\"; W.write(c[2]")
exec(compile(src, 'expert2', 'exec'))
