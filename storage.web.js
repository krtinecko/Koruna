const sessionStorageFallback=new Map();

let storage;
try{
  storage=globalThis.localStorage;
}catch{
  // Browsers that disable persistent storage can still run the demo in memory.
}

export default {
  async getItem(key){
    return storage?storage.getItem(key):sessionStorageFallback.get(key)??null;
  },
  async setItem(key,value){
    if(storage)storage.setItem(key,value);
    else sessionStorageFallback.set(key,value);
  },
  async removeItem(key){
    if(storage)storage.removeItem(key);
    else sessionStorageFallback.delete(key);
  }
};
