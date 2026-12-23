# bütün araçları tek karede gösterir: lineup.sh çıktı [açı] [yükseklik] [uzaklık]
cd "$(dirname "$0")/.."; node test/shot.mjs cars.html "$1" "const {CARS}=await import('/js/data.js');show(Object.keys(CARS).map(k=>[k,{},${2:-1.57},${3:-.04},${4:-9}]))"
