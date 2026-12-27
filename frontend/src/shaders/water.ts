export const surface = `
varying vec2 xy;
void main(){
 xy=position.xz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const water = `
varying vec2 xy;
uniform float seconds, warm, p;
uniform sampler2D sky, crystal;
void main(){
 float r=length(xy)+.025*sin(xy.x*11.)*cos(xy.y*13.);
 float rip=sin(r*47.-seconds*5.)*.024+cos(r*63.-seconds*4.)*.009;
 vec2 u=xy*vec2(.42,.3)+vec2(.5,.58)+rip;
 vec3 reflected=texture2D(sky,clamp(u,0.,1.)).rgb;
 vec3 ice=texture2D(crystal,clamp(u,0.,1.)).rgb;
 vec3 c=mix(reflected,ice,.53*(1.-p))+.025;
 c+=vec3(.57,.83,1.)*(.27*pow(max(0.,rip*31.),4.)+.52*exp(-abs(.93-r)*82.));
 c=mix(c,c.bgr*vec3(1.5,1.,.54),warm);
 gl_FragColor=vec4(c,(1.-smoothstep(.93,.99,r))*.86);
}`;
