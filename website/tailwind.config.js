/** Same theme used by the former Play CDN configuration on all 38 pages. */
module.exports={
  content:{relative:true,files:['./public/**/*.html','./public/**/*.js']},
  theme:{extend:{
    colors:{midnight:'#0B0F19',surface:'#161F30',elevated:'#1E293B',gold:'#C5A059',goldHover:'#D4AF37',
      goldSubtle:'rgba(197, 160, 89, 0.15)',snow:'#F8FAFC'},
    fontFamily:{cinzel:['Cinzel','serif'],outfit:['Outfit','sans-serif'],sans:['Plus Jakarta Sans','sans-serif'],mono:['Space Grotesk','monospace']}
  }}
};
