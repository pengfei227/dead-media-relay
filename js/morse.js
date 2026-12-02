/* Dead Media Relay — morse.js
 * Morse encode/decode + Chinese-to-pinyin conversion.
 * Pure logic, no DOM. Attaches to window.DMR (and module.exports under Node
 * so the codec can be smoke-tested headlessly).
 */
(function (global) {
  'use strict';

  /* International Morse code: letters, digits, common punctuation. */
  var MORSE = {
    A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',     F: '..-.',
    G: '--.',   H: '....',  I: '..',    J: '.---',  K: '-.-',   L: '.-..',
    M: '--',    N: '-.',    O: '---',   P: '.--.',  Q: '--.-',  R: '.-.',
    S: '...',   T: '-',     U: '..-',   V: '...-',  W: '.--',   X: '-..-',
    Y: '-.--',  Z: '--..',
    '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.', '0': '-----',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
    '/': '-..-.',  '(': '-.--.',  ')': '-.--.-', '&': '.-...',  ':': '---...',
    ';': '-.-.-.', '=': '-...-',  '+': '.-.-.',  '-': '-....-', '_': '..--.-',
    '"': '.-..-.', '$': '...-..-', '@': '.--.-.'
  };

  var MORSE_REVERSE = {};
  Object.keys(MORSE).forEach(function (ch) { MORSE_REVERSE[MORSE[ch]] = ch; });

  /* Pinyin for common Chinese characters (no tone marks).
   * Telegraph-era Chinese was sent as four-digit code numbers; this project
   * takes the lightweight route fixed in .kiro/steering/tech.md: Chinese is
   * transliterated to pinyin, then sent as Latin-letter Morse.
   * Characters outside this table are reported as "unsupported" so the UI can
   * tell the user exactly which characters were dropped. */
  var PINYIN = {
    '我': 'WO', '你': 'NI', '他': 'TA', '她': 'TA', '们': 'MEN', '的': 'DE',
    '是': 'SHI', '了': 'LE', '在': 'ZAI', '不': 'BU', '和': 'HE', '有': 'YOU',
    '大': 'DA', '这': 'ZHE', '个': 'GE', '上': 'SHANG', '中': 'ZHONG', '来': 'LAI',
    '到': 'DAO', '人': 'REN', '时': 'SHI', '说': 'SHUO', '国': 'GUO', '也': 'YE',
    '子': 'ZI', '就': 'JIU', '出': 'CHU', '得': 'DE', '可': 'KE', '里': 'LI',
    '后': 'HOU', '自': 'ZI', '以': 'YI', '会': 'HUI', '家': 'JIA', '着': 'ZHE',
    '去': 'QU', '之': 'ZHI', '过': 'GUO', '得': 'DE', '学': 'XUE', '对': 'DUI',
    '年': 'NIAN', '前': 'QIAN', '能': 'NENG', '下': 'XIA', '好': 'HAO', '看': 'KAN',
    '想': 'XIANG', '地': 'DI', '天': 'TIAN', '小': 'XIAO', '心': 'XIN', '生': 'SHENG',
    '同': 'TONG', '么': 'ME', '什': 'SHEN', '发': 'FA', '电': 'DIAN', '报': 'BAO',
    '爱': 'AI', '家': 'JIA', '回': 'HUI', '平': 'PING', '安': 'AN', '到': 'DAO',
    '了': 'LE', '妈': 'MA', '爸': 'BA', '朋': 'PENG', '友': 'YOU', '想': 'XIANG',
    '念': 'NIAN', '快': 'KUAI', '乐': 'LE', '新': 'XIN', '年': 'NIAN', '工': 'GONG',
    '作': 'ZUO', '顺': 'SHUN', '利': 'LI', '身': 'SHEN', '体': 'TI', '健': 'JIAN',
    '康': 'KANG', '万': 'WAN', '事': 'SHI', '如': 'RU', '意': 'YI', '今': 'JIN',
    '晚': 'WAN', '明': 'MING', '昨': 'ZUO', '见': 'JIAN', '面': 'MIAN', '吃': 'CHI',
    '饭': 'FAN', '喝': 'HE', '水': 'SHUI', '茶': 'CHA', '酒': 'JIU', '睡': 'SHUI',
    '觉': 'JIAO', '起': 'QI', '床': 'CHUANG', '走': 'ZOU', '路': 'LU', '车': 'CHE',
    '站': 'ZHAN', '飞': 'FEI', '机': 'JI', '火': 'HUO', '雨': 'YU', '雪': 'XUE',
    '风': 'FENG', '云': 'YUN', '山': 'SHAN', '海': 'HAI', '河': 'HE', '湖': 'HU',
    '花': 'HUA', '草': 'CAO', '树': 'MU', '鸟': 'NIAO', '鱼': 'YU', '猫': 'MAO',
    '狗': 'GOU', '马': 'MA', '牛': 'NIU', '羊': 'YANG', '春': 'CHUN', '夏': 'XIA',
    '秋': 'QIU', '冬': 'DONG', '东': 'DONG', '西': 'XI', '南': 'NAN', '北': 'BEI',
    '左': 'ZUO', '右': 'YOU', '门': 'MEN', '开': 'KAI', '关': 'GUAN', '进': 'JIN',
    '出': 'CHU', '买': 'MAI', '卖': 'MAI', '钱': 'QIAN', '书': 'SHU', '信': 'XIN',
    '话': 'HUA', '语': 'YU', '文': 'WEN', '字': 'ZI', '图': 'TU', '歌': 'GE',
    '笑': 'XIAO', '哭': 'KU', '忙': 'MANG', '累': 'LEI', '饿': 'E', '渴': 'KE',
    '冷': 'LENG', '热': 'RE', '远': 'YUAN', '近': 'JIN', '高': 'GAO', '低': 'DI',
    '长': 'CHANG', '短': 'DUAN', '多': 'DUO', '少': 'SHAO', '新': 'XIN', '旧': 'JIU',
    '红': 'HONG', '黄': 'HUANG', '蓝': 'LAN', '绿': 'LV', '白': 'BAI', '黑': 'HEI',
    '一': 'YI', '二': 'ER', '三': 'SAN', '四': 'SI', '五': 'WU', '六': 'LIU',
    '七': 'QI', '八': 'BA', '九': 'JIU', '十': 'SHI', '百': 'BAI', '千': 'QIAN',
    '今': 'JIN', '明': 'MING', '昨': 'ZUO', '早': 'ZAO', '晚': 'WAN', '夜': 'YE',
    '星': 'XING', '期': 'QI', '月': 'YUE', '日': 'RI', '年': 'NIAN', '号': 'HAO',
    '请': 'QING', '谢': 'XIE', '对': 'DUI', '不': 'BU', '起': 'QI', '没': 'MEI',
    '关': 'GUAN', '系': 'XI', '欢': 'HUAN', '迎': 'YING', '再': 'ZAI', '见': 'JIAN',
    '知': 'ZHI', '道': 'DAO', '等': 'DENG', '找': 'ZHAO', '给': 'GEI', '让': 'RANG',
    '把': 'BA', '被': 'BEI', '从': 'CONG', '向': 'XIANG', '往': 'WANG', '离': 'LI',
    '跟': 'GEN', '比': 'BI', '最': 'ZUI', '很': 'HEN', '太': 'TAI', '真': 'ZHEN',
    '都': 'DOU', '还': 'HAI', '又': 'YOU', '只': 'ZHI', '要': 'YAO', '会': 'HUI',
    '能': 'NENG', '可': 'KE', '以': 'YI', '好': 'HAO', '吧': 'BA', '呢': 'NE',
    '啊': 'A', '呀': 'YA', '哦': 'O', '嗯': 'EN', '哈': 'HA', '老': 'LAO',
    '师': 'SHI', '学': 'XUE', '生': 'SHENG', '校': 'XIAO', '班': 'BAN', '队': 'DUI',
    '长': 'CHANG', '员': 'YUAN', '局': 'JU', '邮': 'YOU', '件': 'JIAN', '包': 'BAO',
    '送': 'SONG', '收': 'SHOU', '发': 'FA', '达': 'DA', '签': 'QIAN', '退': 'TUI',
    '换': 'HUAN', '修': 'XIU', '坏': 'HUAI', '旧': 'JIU', '线': 'XIAN', '网': 'WANG',
    '光': 'GUANG', '声': 'SHENG', '影': 'YING', '像': 'XIANG', '记': 'JI', '忆': 'YI',
    '复': 'FU', '活': 'HUO', '死': 'SI', '亡': 'WANG', '传': 'CHUAN', '输': 'SHU',
    '号': 'HAO', '码': 'MA', '灯': 'DENG', '塔': 'TA', '桥': 'QIAO', '船': 'CHUAN',
    '港': 'GANG', '岸': 'AN', '岛': 'DAO', '城': 'CHENG', '镇': 'ZHEN', '村': 'CUN',
    '路': 'LU', '街': 'JIE', '巷': 'XIANG', '院': 'YUAN', '楼': 'LOU', '房': 'FANG',
    '桌': 'ZHUO', '椅': 'YI', '纸': 'ZHI', '笔': 'BI', '墨': 'MO', '印': 'YIN',
    '章': 'ZHANG', '封': 'FENG', '页': 'YE', '本': 'BEN', '册': 'CE', '画': 'HUA',
    '照': 'ZHAO', '片': 'PIAN', '钟': 'ZHONG', '表': 'BIAO', '铃': 'LING', '鼓': 'GU',
    '琴': 'QIN', '棋': 'QI', '剑': 'JIAN', '刀': 'DAO', '枪': 'QIANG', '炮': 'PAO',
    '军': 'JUN', '兵': 'BING', '将': 'JIANG', '王': 'WANG', '后': 'HOU', '主': 'ZHU',
    '民': 'MIN', '众': 'ZHONG', '友': 'YOU', '敌': 'DI', '亲': 'QIN', '戚': 'QI',
    '哥': 'GE', '姐': 'JIE', '弟': 'DI', '妹': 'MEI', '儿': 'ER', '女': 'NV',
    '父': 'FU', '母': 'MU', '爷': 'YE', '奶': 'NAI', '外': 'WAI', '婆': 'PO',
    '公': 'GONG', '妻': 'QI', '夫': 'FU', '恋': 'LIAN', '婚': 'HUN', '嫁': 'JIA',
    '娶': 'QU', '宝': 'BAO', '贝': 'BEI', '贵': 'GUI', '福': 'FU', '禄': 'LU',
    '寿': 'SHOU', '喜': 'XI', '财': 'CAI', '运': 'YUN', '气': 'QI', '力': 'LI',
    '功': 'GONG', '名': 'MING', '利': 'LI', '誉': 'YU', '望': 'WANG', '声': 'SHENG',
    '誉': 'YU', '梦': 'MENG', '幻': 'HUAN', '影': 'YING', '光': 'GUANG', '辉': 'HUI',
    '煌': 'HUANG', '灿': 'CAN', '烂': 'LAN', '漫': 'MAN', '游': 'YOU', '戏': 'XI',
    '玩': 'WAN', '笑': 'XIAO', '闹': 'NAO', '静': 'JING', '动': 'DONG', '慢': 'MAN',
    '急': 'JI', '稳': 'WEN', '准': 'ZHUN', '狠': 'HEN', '拼': 'PIN', '赢': 'YING',
    '输': 'SHU', '胜': 'SHENG', '败': 'BAI', '平': 'PING', '局': 'JU', '赛': 'SAI',
    '球': 'QIU', '跑': 'PAO', '跳': 'TIAO', '游': 'YOU', '泳': 'YONG', '爬': 'PA',
    '飞': 'FEI', '翔': 'XIANG', '舞': 'WU', '唱': 'CHANG', '听': 'TING', '看': 'KAN',
    '闻': 'WEN', '问': 'WEN', '答': 'DA', '读': 'DU', '写': 'XIE', '画': 'HUA',
    '做': 'ZUO', '作': 'ZUO', '工': 'GONG', '农': 'NONG', '商': 'SHANG', '医': 'YI',
    '药': 'YAO', '病': 'BING', '痛': 'TONG', '伤': 'SHANG', '治': 'ZHI', '愈': 'YU',
    '救': 'JIU', '帮': 'BANG', '助': 'ZHU', '扶': 'FU', '持': 'CHI', '护': 'HU',
    '爱': 'AI', '心': 'XIN', '情': 'QING', '感': 'GAN', '恩': 'EN', '谢': 'XIE',
    '歉': 'QIAN', '悔': 'HUI', '恨': 'HEN', '愁': 'CHOU', '忧': 'YOU', '虑': 'LV',
    '怕': 'PA', '惊': 'JING', '喜': 'XI', '怒': 'NU', '哀': 'AI', '乐': 'LE',
    '苦': 'KU', '甜': 'TIAN', '酸': 'SUAN', '辣': 'LA', '咸': 'XIAN', '淡': 'DAN',
    '香': 'XIANG', '臭': 'CHOU', '美': 'MEI', '丑': 'CHOU', '善': 'SHAN', '恶': 'E',
    '真': 'ZHEN', '假': 'JIA', '虚': 'XU', '实': 'SHI', '空': 'KONG', '满': 'MAN',
    '干': 'GAN', '湿': 'SHI', '软': 'RUAN', '硬': 'YING', '轻': 'QING', '重': 'ZHONG',
    '厚': 'HOU', '薄': 'BO', '宽': 'KUAN', '窄': 'ZHAI', '深': 'SHEN', '浅': 'QIAN',
    '圆': 'YUAN', '方': 'FANG', '尖': 'JIAN', '平': 'PING', '直': 'ZHI', '弯': 'WAN',
    '正': 'ZHENG', '反': 'FAN', '对': 'DUI', '错': 'CUO', '是': 'SHI', '非': 'FEI',
    '有': 'YOU', '无': 'WU', '存': 'CUN', '在': 'ZAI', '生': 'SHENG', '死': 'SI',
    '老': 'LAO', '少': 'SHAO', '幼': 'YOU', '壮': 'ZHUANG', '弱': 'RUO', '强': 'QIANG',
    '大': 'DA', '小': 'XIAO', '巨': 'JU', '微': 'WEI', '宏': 'HONG', '细': 'XI',
    '已': 'YI', '经': 'JING', '现': 'XIAN', '候': 'HOU', '它': 'TA', '您': 'NIN',
    '每': 'MEI', '次': 'CI', '些': 'XIE', '样': 'YANG', '种': 'ZHONG', '部': 'BU',
    '分': 'FEN', '己': 'JI', '别': 'BIE', '刚': 'GANG', '才': 'CAI', '勿': 'WU',
    '怎': 'ZEN', '哪': 'NA', '那': 'NA', '谁': 'SHEI', '所': 'SUO', '因': 'YIN',
    '为': 'WEI', '但': 'DAN', '而': 'ER', '或': 'HUO', '然': 'RAN', '当': 'DANG',
    '其': 'QI', '与': 'YU', '于': 'YU', '及': 'JI', '并': 'BING', '手': 'SHOU',
    '脑': 'NAO', '视': 'SHI', '烟': 'YAN', '全': 'QUAN', '告': 'GAO', '诉': 'SU',
    '加': 'JIA', '油': 'YOU', '条': 'TIAO', '试': 'SHI', '测': 'CE'
  };

  function isCJK(ch) {
    var code = ch.charCodeAt(0);
    return (code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF);
  }

  /* Convert raw user text into a transmittable plan.
   * Returns { text, unsupported } where text is uppercase A-Z0-9/punct/space
   * and unsupported lists the characters that had to be dropped. */
  function toTransmittable(raw) {
    var out = [];
    var unsupported = [];
    var chars = String(raw || '').split('');
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (ch === ' ' || ch === '\n' || ch === '\t') { out.push(' '); continue; }
      var up = ch.toUpperCase();
      if (MORSE[up]) { out.push(up); continue; }
      if (isCJK(ch)) {
        if (PINYIN[ch]) { out.push(PINYIN[ch]); continue; }
        unsupported.push(ch); continue;
      }
      /* Full-width punctuation common in Chinese input. */
      var fw = { '，': ',', '。': '.', '？': '?', '！': '!', '：': ':', '；': ';',
                 '（': '(', '）': ')', '－': '-', '／': '/', '＠': '@' };
      if (fw[ch]) { out.push(fw[ch]); continue; }
      unsupported.push(ch);
    }
    return {
      text: out.join('').replace(/\s+/g, ' ').replace(/^ +| +$/g, ''),
      unsupported: unsupported
    };
  }

  /* Encode transmittable text to Morse.
   * Returns { display, tokens } — display is the human string with spaces
   * between letters and " / " between words; tokens is a flat timeline of
   * { type: 'dit'|'dah'|'gap', char } used by the audio/visual scheduler. */
  function encode(text) {
    var words = String(text).split(' ');
    var displayWords = [];
    var tokens = [];
    words.forEach(function (word, wi) {
      if (!word) return;
      var codes = [];
      word.split('').forEach(function (ch, ci) {
        var code = MORSE[ch];
        if (!code) return;
        codes.push(code);
        code.split('').forEach(function (sym) {
          tokens.push({ type: sym === '.' ? 'dit' : 'dah', char: ch });
          tokens.push({ type: 'gap', units: 1, char: ch }); /* intra-letter gap */
        });
        /* Replace trailing intra gap with letter gap (3 units total). */
        tokens.pop();
        tokens.push({ type: 'gap', units: 3, char: ch });
        if (ci === word.length - 1) tokens.pop();
      });
      displayWords.push(codes.join(' '));
      if (wi < words.length - 1) tokens.push({ type: 'gap', units: 7, char: ' ' });
    });
    return { display: displayWords.join(' / '), tokens: tokens };
  }

  function codeOf(ch) { return MORSE[ch] || null; }
  function charOf(code) { return MORSE_REVERSE[code] || null; }

  var api = {
    MORSE: MORSE,
    PINYIN: PINYIN,
    toTransmittable: toTransmittable,
    encode: encode,
    codeOf: codeOf,
    charOf: charOf
  };

  global.DMR = global.DMR || {};
  global.DMR.morse = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
