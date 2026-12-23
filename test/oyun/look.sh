# kullanım: test/look.sh <araç kimliği> <çıktı öneki>  → önek0.png stok (6 açı), önek1.png ön/arka yakın, önek2.png modifiyeli
cd "$(dirname "$0")/.."
i=$1; SIZE=1280x720 node test/shot.mjs cars.html "$2" \
"show([['$i',{},.62,.16,8.4],['$i',{},1.57,.04,8.8],['$i',{},2.55,.16,8.4],['$i',{},0,.06,6.8],['$i',{},3.1416,.06,6.8],['$i',{},.9,.75,8.6]])" \
"show([['$i',{},.35,.06,4],['$i',{},2.8,.06,4]])" \
"show([['$i',{front:2,rear:2,skirt:2,wide:2,hood:2,rim:3,rimSize:2,susp:3,exhaust:1,weight:3,tint:1,spoiler:3,paint:'#b3122a'},.62,.16,6.2],['$i',{front:1,rear:1,skirt:1,wide:1,hood:1,rim:2,rimSize:1,susp:2,paint:'#0f4fa8',vinyl:2,spoiler:(await import('/js/data.js')).CARS['$i'].spoilers.at(1)},2.5,.18,6.2],['$i',{wide:2,front:2,susp:3,rimSize:2,vinyl:4,paint:'#0b0d0f',vinylColor:'#ff4d12'},1.57,.05,6.4],['$i',{front:2,rear:2,exhaust:2,finish:1},3.1416,.08,5]])"
