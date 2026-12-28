'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const file=path.join(__dirname,'..','edge-back.js');
test('edge swipe requires edge start, horizontal intent and meaningful travel',()=>{
 assert.ok(fs.existsSync(file),'edge swipe controller is missing');
 const {gesture}=require(file);
 assert.equal(gesture.start(15,100,1,false),true);
 assert.equal(gesture.start(35,100,1,false),false);
 assert.equal(gesture.start(5,100,2,false),false);
 assert.equal(gesture.start(5,100,1,true),false);
 assert.equal(gesture.move(62,5),'horizontal');
 assert.equal(gesture.move(10,48),'cancel');
 assert.equal(gesture.move(-20,5),'cancel');
 assert.equal(gesture.commit(90,18,390),true);
 assert.equal(gesture.commit(40,5,390),false);
 assert.equal(gesture.commit(95,80,390),false);
});
test('back is scoped: overlays, nested analytics and workout overview, never cancel or exit root tabs',()=>{
 assert.ok(fs.existsSync(file),'edge swipe controller is missing');
 const {backTarget}=require(file);
 assert.equal(backTarget({busy:true,modal:true}),null);
 assert.equal(backTarget({modal:true,popover:true,workout:true}),'modal');
 assert.equal(backTarget({popover:true,workout:true}),'popover');
 assert.equal(backTarget({detail:true,tab:'progress'}),'detail');
 assert.equal(backTarget({settings:true,tab:'menu'}),'settings');
 assert.equal(backTarget({workout:true,tab:'home'}),'workout');
 for(const tab of ['home','history','progress','weight','menu','shoot'])assert.equal(backTarget({tab}),null);
});
