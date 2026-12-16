module.exports=({config})=>{
  const baseUrl=process.env.KORUNA_WEB_BASE_PATH;
  return {
    ...config,
    web:{...config.web,bundler:'metro',output:'single'},
    ...(baseUrl?{experiments:{...config.experiments,baseUrl}}:{})
  };
};
