# kullanım: test/oyun/look.sh <araç kimliği> <çıktı öneki>  → önek0 stok 6 açı, önek1 ön yakın, önek2 arka yakın, önek3 modifiyeli
cd "$(dirname "$0")/../.."
i=$1; SIZE=1280x720 node test/oyun/shot.mjs "cars.html?id=$i" "$2" \
"show([['$i',{},.62,.16,7],['$i',{},1.57,.04,7.6],['$i',{},2.55,.16,7],['$i',{},0,.06,6],['$i',{},3.1416,.06,6],['$i',{},.9,.75,7.6]])" \
"show([['$i',{},.55,.12,5]])" "show([['$i',{},2.6,.12,5]])" \
"show([['$i',{front:2,rear:2,skirt:2,wide:2,hood:2,rim:3,rimSize:2,susp:3,exhaust:1,weight:3,tint:1,spoiler:3,paint:'#b3122a'},.62,.16,5.6],['$i',{front:1,rear:1,skirt:1,wide:1,hood:1,rim:2,rimSize:1,susp:2,paint:'#0f4fa8',vinyl:2,spoiler:(await import('/js/data.js')).CARS['$i'].spoilers.at(1)},2.5,.18,5.6],['$i',{wide:2,front:2,susp:3,rimSize:2,vinyl:4,paint:'#0b0d0f',vinylColor:'#ff4d12',spoiler:(await import('/js/data.js')).CARS['$i'].spoilers.at(2)},1.57,.05,6.4],['$i',{front:2,rear:2,exhaust:2,finish:1},2.9,.1,5]])"
